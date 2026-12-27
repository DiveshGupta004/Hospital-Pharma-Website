import { z } from "zod";

export const text = (max) => z.string().trim().min(1).max(max);
export const email = text(254).toLowerCase().pipe(z.email());
export const objectId = z
  .string()
  .regex(/^[0-9a-f]{24}$/i, "Expected a MongoDB ID.");
export const pagination = {
  page: z.coerce.number().int().min(1).max(10000).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(25),
};

export const credentials = z.strictObject({
  email,
  password: z
    .string()
    .min(12)
    .refine(
      (value) => Buffer.byteLength(value) <= 72,
      "Password must fit within 72 UTF-8 bytes.",
    ),
});
