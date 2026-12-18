import { createHmac, timingSafeEqual } from "node:crypto";

// Prazos (Lisboa, inverno = UTC+0):
// escolha até 23 dez 2026 23h59; vale utilizável até 24 dez 2026 23h59.
export const CHOICE_DEADLINE = Date.UTC(2026, 11, 23, 23, 59, 59);
export const VOUCHER_DEADLINE = Date.UTC(2026, 11, 24, 23, 59, 59);

export interface CaseToken {
  caseRef: string; // REC-2026-XXXX
  orderNumber: string; // EC-XXXXXX
  paidAmountCents: number;
  chargeId?: string;
  paymentIntentId?: string;
  exp: number; // epoch ms
}

function secret(): string {
  const value = process.env.LINK_SIGNING_SECRET;
  if (!value) throw new Error("LINK_SIGNING_SECRET não configurado");
  return value;
}

function b64url(input: Buffer | string): string {
  return Buffer.from(input).toString("base64url");
}

export function signToken(payload: CaseToken, signingSecret = secret()): string {
  const body = b64url(JSON.stringify(payload));
  const sig = createHmac("sha256", signingSecret).update(body).digest();
  return `${body}.${b64url(sig)}`;
}

export function verifyToken(
  token: string,
  signingSecret = secret(),
  now = Date.now(),
): CaseToken {
  const [body, sig] = token.split(".");
  if (!body || !sig) throw new Error("Link inválido");
  const expected = createHmac("sha256", signingSecret).update(body).digest();
  const given = Buffer.from(sig, "base64url");
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) {
    throw new Error("Link inválido");
  }
  const payload = JSON.parse(
    Buffer.from(body, "base64url").toString("utf8"),
  ) as CaseToken;
  if (
    !payload.caseRef ||
    !payload.orderNumber ||
    !Number.isInteger(payload.paidAmountCents) ||
    payload.paidAmountCents <= 0
  ) {
    throw new Error("Link inválido");
  }
  if (now > payload.exp) throw new Error("Este link expirou");
  return payload;
}
