import { Router } from "express";
import multer from "multer";
import { z } from "zod";
import { prisma } from "../lib/db";
import { requireAuth, AuthedRequest } from "../middleware/auth";
import { analyzeMealPhoto } from "../services/claudeVision";

const router = Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 8 * 1024 * 1024 } });

router.use(requireAuth);

router.post("/analyze", upload.single("photo"), async (req: AuthedRequest, res) => {
  if (!req.file) {
    return res.status(400).json({ error: "Липсва снимка (поле 'photo')" });
  }
  const mediaType = req.file.mimetype;
  if (!["image/jpeg", "image/png", "image/webp"].includes(mediaType)) {
    return res.status(400).json({ error: "Поддържат се само JPEG, PNG или WebP снимки" });
  }

  try {
    const imageBase64 = req.file.buffer.toString("base64");
    const analysis = await analyzeMealPhoto(imageBase64, mediaType);
    return res.json({ analysis, imageBase64: `data:${mediaType};base64,${imageBase64}` });
  } catch (err) {
    console.error("Meal analysis failed:", err);
    return res.status(502).json({ error: "Разпознаването на храната се провали. Опитай отново." });
  }
});

const saveMealSchema = z.object({
  name: z.string().min(1),
  calories: z.number().nonnegative(),
  proteinG: z.number().nonnegative(),
  carbsG: z.number().nonnegative(),
  fatG: z.number().nonnegative(),
  imageBase64: z.string().optional(),
  eatenAt: z.string().datetime().optional(),
});

router.post("/", async (req: AuthedRequest, res) => {
  const parsed = saveMealSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.flatten() });
  }
  const { name, calories, proteinG, carbsG, fatG, imageBase64, eatenAt } = parsed.data;

  const entry = await prisma.mealEntry.create({
    data: {
      userId: req.userId as string,
      name,
      calories,
      proteinG,
      carbsG,
      fatG,
      imageBase64,
      eatenAt: eatenAt ? new Date(eatenAt) : new Date(),
    },
  });

  return res.status(201).json(entry);
});

router.get("/", async (req: AuthedRequest, res) => {
  const dateParam = typeof req.query.date === "string" ? req.query.date : undefined;

  let where: { userId: string; eatenAt?: { gte: Date; lt: Date } } = { userId: req.userId as string };
  if (dateParam) {
    const start = new Date(dateParam);
    if (isNaN(start.getTime())) {
      return res.status(400).json({ error: "Невалидна дата, очакван формат YYYY-MM-DD" });
    }
    start.setHours(0, 0, 0, 0);
    const end = new Date(start);
    end.setDate(end.getDate() + 1);
    where = { ...where, eatenAt: { gte: start, lt: end } };
  }

  const entries = await prisma.mealEntry.findMany({ where, orderBy: { eatenAt: "desc" } });
  return res.json(entries);
});

router.delete("/:id", async (req: AuthedRequest, res) => {
  const entry = await prisma.mealEntry.findUnique({ where: { id: req.params.id } });
  if (!entry || entry.userId !== req.userId) {
    return res.status(404).json({ error: "Записът не е намерен" });
  }
  await prisma.mealEntry.delete({ where: { id: entry.id } });
  return res.status(204).send();
});

router.get("/summary/daily", async (req: AuthedRequest, res) => {
  const dateParam = typeof req.query.date === "string" ? req.query.date : new Date().toISOString().slice(0, 10);
  const start = new Date(dateParam);
  if (isNaN(start.getTime())) {
    return res.status(400).json({ error: "Невалидна дата, очакван формат YYYY-MM-DD" });
  }
  start.setHours(0, 0, 0, 0);
  const end = new Date(start);
  end.setDate(end.getDate() + 1);

  const entries = await prisma.mealEntry.findMany({
    where: { userId: req.userId as string, eatenAt: { gte: start, lt: end } },
  });

  const totals = entries.reduce(
    (acc, e) => ({
      calories: acc.calories + e.calories,
      proteinG: acc.proteinG + e.proteinG,
      carbsG: acc.carbsG + e.carbsG,
      fatG: acc.fatG + e.fatG,
    }),
    { calories: 0, proteinG: 0, carbsG: 0, fatG: 0 }
  );

  return res.json({ date: dateParam, totals, mealCount: entries.length });
});

export default router;
