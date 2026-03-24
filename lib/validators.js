import { z } from "zod";

export const usernameSchema = z
  .string()
  .trim()
  .min(3)
  .max(30)
  .regex(/^[a-z0-9_]+$/, "Use lowercase letters, numbers, or underscore.");

export const passwordSchema = z
  .string()
  .min(8, "Password must be at least 8 characters.")
  .max(200);

export const registerSchema = z.object({
  username: usernameSchema,
  displayName: z.string().trim().min(1).max(80),
  password: passwordSchema,
});

export const loginSchema = z.object({
  username: usernameSchema,
  password: z.string().min(1),
});

export const createCircleSchema = z.object({
  name: z.string().trim().min(1).max(120),
  startDate: z.string().min(1),
  durationDays: z.coerce.number().int().min(1).max(365).default(30),
  goalPeriod: z.enum(["daily", "weekly", "monthly"]).default("daily"),
  periodTarget: z.coerce.number().int().min(1).max(10000).default(100),
  dailyTarget: z.coerce.number().int().min(1).max(10000).default(100),
  penaltyPerMiss: z.coerce.number().min(0.01).max(100).default(0.1),
  currencyCode: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z]{3}$/, "Currency must be a 3-letter code.")
    .default("HKD"),
});

export const entrySchema = z.object({
  date: z.string().optional(),
  count: z.coerce.number().int().min(0).max(10000),
  notes: z.string().max(400).optional(),
  evidenceType: z.enum([
    "image",
    "video",
    "screenshot",
    "link",
    "pose_counter",
  ]),
  evidenceUrl: z.url(),
});

export const evidenceSchema = z.object({
  type: z.enum(["image", "video", "screenshot", "link", "pose_counter"]),
  url: z.url(),
});
