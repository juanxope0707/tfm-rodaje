import { createHash, randomBytes } from "node:crypto";
import type { TokenService } from "@/application/hojas";

/**
 * Tokens de los enlaces de hoja de rodaje (ADR-006): 16 bytes del generador criptográfico del sistema
 * (128 bits) en base64url, y SHA-256 en hexadecimal para guardar solo el hash.
 */
export const tokensNode: TokenService = {
  generate: () => randomBytes(16).toString("base64url"),
  hash: (token) => createHash("sha256").update(token, "utf8").digest("hex"),
};
