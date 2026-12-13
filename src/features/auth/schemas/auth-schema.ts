import { z } from "zod";

export const loginSchema = z
  .object({
    email: z
      .string()
      .trim()
      .min(1, "Email address is required.")
      .email("Enter a valid email address."),
    password: z
      .string()
      .min(1, "Password is required.")
      .max(128, "Password must be under 128 characters."),
  })
  .strict();

export type LoginSchemaInput = z.infer<typeof loginSchema>;
