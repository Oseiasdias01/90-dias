// src/lib/security.ts
// Validação de assinatura HMAC-SHA256 do webhook Meta

import { createHmac, timingSafeEqual } from "crypto";

/**
 * Verifica se o payload recebido corresponde à assinatura
 * enviada pelo Meta no header x-hub-signature-256.
 *
 * Retorna true se válido, false se inválido ou ausente.
 */
export function verifyWebhookSignature(
  payload: string,      // corpo da requisição como string raw
  signature: string     // valor do header x-hub-signature-256
): boolean {
  const secret = process.env.META_APP_SECRET;
  if (!secret) {
    console.warn("[security] META_APP_SECRET não definido — assinatura ignorada em dev.");
    return process.env.NODE_ENV !== "production";
  }

  // Formato esperado: "sha256=<hash>"
  if (!signature.startsWith("sha256=")) return false;

  const receivedHash = signature.slice(7); // remove "sha256="
  const expectedHash = createHmac("sha256", secret)
    .update(payload, "utf8")
    .digest("hex");

  try {
    // Comparação em tempo constante para evitar timing attacks
    return timingSafeEqual(
      Buffer.from(receivedHash, "hex"),
      Buffer.from(expectedHash, "hex")
    );
  } catch {
    return false;
  }
}
