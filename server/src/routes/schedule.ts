import { Router } from "express";
import { z } from "zod";
import { prisma } from "../prisma.js";
import { requireAuth } from "../middleware/auth.js";

const router = Router();
router.use(requireAuth);

const blockBase = z.object({
  dayOfWeek: z.number().int().min(0).max(6),
  startMin: z.number().int().min(0).max(1440),
  endMin: z.number().int().min(0).max(1440),
  subjectId: z.string().optional().nullable(),
});

// full-object create requires end after start
const blockSchema = blockBase.refine((b) => b.endMin > b.startMin, {
  message: "End time must be after start time",
});

// GET /api/schedule
router.get("/", async (req, res) => {
  const blocks = await prisma.scheduleBlock.findMany({
    where: { userId: req.userId },
    orderBy: [{ dayOfWeek: "asc" }, { startMin: "asc" }],
    include: { subject: { select: { id: true, name: true, color: true } } },
  });
  res.json(blocks);
});

// POST /api/schedule
router.post("/", async (req, res) => {
  const parsed = blockSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0].message });
  }
  const data = parsed.data;

  if (data.subjectId) {
    const owns = await prisma.subject.findFirst({
      where: { id: data.subjectId, userId: req.userId },
    });
    if (!owns) return res.status(400).json({ error: "Invalid subject" });
  }

  const block = await prisma.scheduleBlock.create({
    data: { ...data, subjectId: data.subjectId ?? null, userId: req.userId! },
    include: { subject: { select: { id: true, name: true, color: true } } },
  });
  res.status(201).json(block);
});

// PUT /api/schedule/:id
router.put("/:id", async (req, res) => {
  const parsed = blockBase
    .partial()
    .refine((b) => b.startMin === undefined || b.endMin === undefined || b.endMin > b.startMin, {
      message: "End time must be after start time",
    })
    .safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0].message });
  }
  const existing = await prisma.scheduleBlock.findFirst({
    where: { id: req.params.id, userId: req.userId },
  });
  if (!existing) return res.status(404).json({ error: "Schedule block not found" });

  const block = await prisma.scheduleBlock.update({
    where: { id: req.params.id },
    data: parsed.data,
    include: { subject: { select: { id: true, name: true, color: true } } },
  });
  res.json(block);
});

// DELETE /api/schedule/:id
router.delete("/:id", async (req, res) => {
  const existing = await prisma.scheduleBlock.findFirst({
    where: { id: req.params.id, userId: req.userId },
  });
  if (!existing) return res.status(404).json({ error: "Schedule block not found" });

  await prisma.scheduleBlock.delete({ where: { id: req.params.id } });
  res.status(204).end();
});

export default router;
