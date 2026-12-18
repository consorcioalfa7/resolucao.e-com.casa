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
  name?: string;
  email?: string;
  exp: number; // epoch ms
}

// Token v2 compacto: chaves curtas e exp em segundos, para links curtos
// /r/<token> apresentáveis em email. A verificação aceita v1 (chaves longas,
// exp em ms) e v2 — links já gerados continuam a funcionar.
interface CompactPayload {
  c: string;
  o: string;
  a: number;
  ch?: string;
  pi?: string;
  n?: string;
  m?: string;
  e: number; // epoch segundos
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
  const compact: CompactPayload = {
    c: payload.caseRef,
    o: payload.orderNumber,
    a: payload.paidAmountCents,
    ...(payload.chargeId ? { ch: payload.chargeId } : {}),
    ...(payload.paymentIntentId ? { pi: payload.paymentIntentId } : {}),
    ...(payload.name ? { n: payload.name } : {}),
    ...(payload.email ? { m: payload.email } : {}),
    e: Math.floor(payload.exp / 1000),
  };
  const body = b64url(JSON.stringify(compact));
  const sig = createHmac("sha256", signingSecret).update(body).digest();
  return `${body}.${b64url(sig)}`;
}

function normalize(raw: Record<string, unknown>): CaseToken {
  const expRaw = Number(raw.e ?? raw.exp);
  return {
    caseRef: String(raw.c ?? raw.caseRef ?? ""),
    orderNumber: String(raw.o ?? raw.orderNumber ?? ""),
    paidAmountCents: Number(raw.a ?? raw.paidAmountCents),
    chargeId: (raw.ch ?? raw.chargeId) as string | undefined,
    paymentIntentId: (raw.pi ?? raw.paymentIntentId) as string | undefined,
    name: (raw.n ?? raw.name) as string | undefined,
    email: (raw.m ?? raw.email) as string | undefined,
    exp: expRaw < 1e12 ? expRaw * 1000 : expRaw,
  };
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
  let payload: CaseToken;
  try {
    const raw = JSON.parse(Buffer.from(body, "base64url").toString("utf8"));
    // Tokens de outras campanhas (ex.: oferta "bogo") não são resolução.
    if (raw.t) throw new Error("Link inválido");
    payload = normalize(raw);
  } catch {
    throw new Error("Link inválido");
  }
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
