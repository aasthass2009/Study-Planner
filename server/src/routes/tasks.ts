import { Router } from "express";
import { z } from "zod";
import { Prisma } from "@prisma/client";
import { prisma } from "../prisma.js";
import { requireAuth } from "../middleware/auth.js";

const router = Router();
router.use(requireAuth);

const priority = z.enum(["low", "medium", "high"]);
const status = z.enum(["todo", "in_progress", "done"]);

const taskSchema = z.object({
  title: z.string().min(1, "Title is required"),
  description: z.string().optional().nullable(),
  dueDate: z.string().datetime().optional().nullable(),
  priority: priority.optional(),
  status: status.optional(),
  subjectId: z.string().optional().nullable(),
});

// GET /api/tasks?subjectId=&priority=&status=&sort=dueDate|priority|createdAt&order=asc|desc
router.get("/", async (req, res) => {
  const { subjectId, priority: p, status: s, sort, order } = req.query;

  const where: Prisma.TaskWhereInput = { userId: req.userId };
  if (typeof subjectId === "string" && subjectId) where.subjectId = subjectId;
  if (typeof p === "string" && priority.safeParse(p).success) where.priority = p as any;
  if (typeof s === "string" && status.safeParse(s).success) where.status = s as any;

  const dir = order === "asc" ? "asc" : "desc";
  let orderBy: Prisma.TaskOrderByWithRelationInput = { createdAt: "desc" };
  if (sort === "dueDate") orderBy = { dueDate: dir };
  else if (sort === "priority") orderBy = { priority: dir };
  else if (sort === "createdAt") orderBy = { createdAt: dir };

  const tasks = await prisma.task.findMany({
    where,
    orderBy,
    include: { subject: { select: { id: true, name: true, color: true } } },
  });
  res.json(tasks);
});

// POST /api/tasks
router.post("/", async (req, res) => {
  const parsed = taskSchema.safeParse(req.body);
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

  const task = await prisma.task.create({
    data: {
      title: data.title,
      description: data.description ?? null,
      dueDate: data.dueDate ? new Date(data.dueDate) : null,
      priority: data.priority ?? "medium",
      status: data.status ?? "todo",
      subjectId: data.subjectId ?? null,
      userId: req.userId!,
    },
    include: { subject: { select: { id: true, name: true, color: true } } },
  });
  res.status(201).json(task);
});

// PUT /api/tasks/:id
router.put("/:id", async (req, res) => {
  const parsed = taskSchema.partial().safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0].message });
  }
  const existing = await prisma.task.findFirst({
    where: { id: req.params.id, userId: req.userId },
  });
  if (!existing) return res.status(404).json({ error: "Task not found" });

  const data = parsed.data;
  const task = await prisma.task.update({
    where: { id: req.params.id },
    data: {
      ...(data.title !== undefined && { title: data.title }),
      ...(data.description !== undefined && { description: data.description }),
      ...(data.dueDate !== undefined && {
        dueDate: data.dueDate ? new Date(data.dueDate) : null,
      }),
      ...(data.priority !== undefined && { priority: data.priority }),
      ...(data.status !== undefined && { status: data.status }),
      ...(data.subjectId !== undefined && { subjectId: data.subjectId }),
    },
    include: { subject: { select: { id: true, name: true, color: true } } },
  });
  res.json(task);
});

// DELETE /api/tasks/:id
router.delete("/:id", async (req, res) => {
  const existing = await prisma.task.findFirst({
    where: { id: req.params.id, userId: req.userId },
  });
  if (!existing) return res.status(404).json({ error: "Task not found" });

  await prisma.task.delete({ where: { id: req.params.id } });
  res.status(204).end();
});

export default router;
