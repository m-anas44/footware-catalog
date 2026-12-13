import { randomBytes } from "node:crypto";

export function generatePublicId(prefix: string): string {
  const token = randomBytes(12).toString("hex");
  return `${prefix}_${token}`;
}
