import { ApplyType, Source, Status } from "@prisma/client";
import { z } from "zod";

export const createApplicationSchema = z.object({
  company: z.string().trim().min(1),
  role: z.string().trim().min(1),
  jobUrl: z
    .string()
    .url()
    .optional()
    .or(z.literal(""))
    .transform((v) => v || undefined),
  source: z.nativeEnum(Source),
  applyType: z.nativeEnum(ApplyType),
  resumeVariant: z
    .string()
    .trim()
    .optional()
    .or(z.literal(""))
    .transform((v) => v || undefined),
  notes: z
    .string()
    .trim()
    .optional()
    .or(z.literal(""))
    .transform((v) => v || undefined),
  appliedAt: z.string().datetime().optional(),
});

export const updateApplicationSchema = createApplicationSchema
  .partial()
  .extend({
    status: z.nativeEnum(Status).optional(),
    lastContactAt: z.string().datetime().optional().nullable(),
    contactName: z
      .string()
      .trim()
      .optional()
      .or(z.literal(""))
      .transform((v) => v || undefined),
    contactEmail: z
      .string()
      .email()
      .optional()
      .or(z.literal(""))
      .transform((v) => v || undefined),
  });

export const updateStatusSchema = z.object({
  status: z.nativeEnum(Status),
});

export const signupSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  name: z.string().trim().optional(),
});

export const captureSchema = z.object({
  company: z.string().trim().min(1),
  role: z.string().trim().min(1),
  jobUrl: z.string().url().optional(),
  source: z.nativeEnum(Source),
  applyType: z.nativeEnum(ApplyType),
  resumeVariant: z.string().trim().optional(),
  notes: z.string().trim().optional(),
});
