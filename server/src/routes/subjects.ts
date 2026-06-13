import { Router } from "express";
import { z } from "zod";
import { prisma } from "../prisma.js";
import { requireAuth } from "../middleware/auth.js";

const router = Router();
router.use(requireAuth);

const subjectSchema = z.object({
  name: z.string().min(1, "Name is required"),
  color: z.string().regex(/^#([0-9a-fA-F]{6})$/, "Color must be a hex value").optional(),
  weeklyTargetHrs: z.number().min(0).max(168).optional(),
});

// GET /api/subjects — list with task counts
router.get("/", async (req, res) => {
  const subjects = await prisma.subject.findMany({
    where: { userId: req.userId },
    orderBy: { createdAt: "asc" },
    include: {
      _count: { select: { tasks: true } },
      tasks: { select: { status: true } },
    },
  });

  const withStats = subjects.map((s) => {
    const total = s.tasks.length;
    const done = s.tasks.filter((t) => t.status === "done").length;
    const { tasks, _count, ...rest } = s;
    return { ...rest, totalTasks: total, doneTasks: done };
  });

  res.json(withStats);
});

// POST /api/subjects
router.post("/", async (req, res) => {
  const parsed = subjectSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0].message });
  }
  const subject = await prisma.subject.create({
    data: { ...parsed.data, userId: req.userId! },
  });
  res.status(201).json(subject);
});

// PUT /api/subjects/:id
router.put("/:id", async (req, res) => {
  const parsed = subjectSchema.partial().safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0].message });
  }
  const existing = await prisma.subject.findFirst({
    where: { id: req.params.id, userId: req.userId },
  });
  if (!existing) return res.status(404).json({ error: "Subject not found" });

  const subject = await prisma.subject.update({
    where: { id: req.params.id },
    data: parsed.data,
  });
  res.json(subject);
});

// DELETE /api/subjects/:id
router.delete("/:id", async (req, res) => {
  const existing = await prisma.subject.findFirst({
    where: { id: req.params.id, userId: req.userId },
  });
  if (!existing) return res.status(404).json({ error: "Subject not found" });

  await prisma.subject.delete({ where: { id: req.params.id } });
  res.status(204).end();
});

export default router;
