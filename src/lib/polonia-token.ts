import { createHmac, timingSafeEqual } from "node:crypto";

// Token da campanha Polónia: vale de 2× o valor pago (PLN convertido
// para EUR à taxa fixa da campanha), sem opção de reembolso por agora.
// Tipo próprio "polonia": nunca é aceite nas rotas /r/, /o/ nem /m/.
// Vale reutilizável até expirar (24 dez 2026 23:59 Lisboa).
export const PLN_EUR_RATE = 4.4434;

export function voucherEurCentsFromPln(paidPln: number): number {
  if (!Number.isFinite(paidPln) || paidPln <= 0) throw new Error("Kwota PLN nieprawidłowa");
  return Math.round(((paidPln * 2) / PLN_EUR_RATE) * 100);
}

export interface PoloniaToken {
  caseRef: string;
  voucherCents: number; // EUR, 2× pago convertido
  paidPlnCents?: number; // grosze, só contexto/transparência
  name?: string;
  email?: string;
  exp: number;
}

interface CompactPayload {
  t: "polonia";
  c: string;
  v: number;
  p?: number;
  n?: string;
  m?: string;
  e: number;
}

function secret(): string {
  const value = process.env.LINK_SIGNING_SECRET;
  if (!value) throw new Error("LINK_SIGNING_SECRET não configurado");
  return value;
}

const b64url = (input: Buffer | string) => Buffer.from(input).toString("base64url");

export function signPoloniaToken(payload: PoloniaToken, signingSecret = secret()): string {
  const compact: CompactPayload = {
    t: "polonia",
    c: payload.caseRef,
    v: payload.voucherCents,
    ...(payload.paidPlnCents ? { p: payload.paidPlnCents } : {}),
    ...(payload.name ? { n: payload.name } : {}),
    ...(payload.email ? { m: payload.email } : {}),
    e: Math.floor(payload.exp / 1000),
  };
  const body = b64url(JSON.stringify(compact));
  const sig = createHmac("sha256", signingSecret).update(body).digest();
  return `${body}.${b64url(sig)}`;
}

export class PoloniaExpiredError extends Error {
  constructor() {
    super("Ten bon już wygasł");
    this.name = "PoloniaExpiredError";
  }
}

export function verifyPoloniaToken(
  token: string,
  signingSecret = secret(),
  now = Date.now(),
): PoloniaToken {
  const [body, sig] = token.split(".");
  if (!body || !sig) throw new Error("Nieprawidłowy link");
  const expected = createHmac("sha256", signingSecret).update(body).digest();
  const given = Buffer.from(sig, "base64url");
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) {
    throw new Error("Nieprawidłowy link");
  }
  let raw: Record<string, unknown>;
  try {
    raw = JSON.parse(Buffer.from(body, "base64url").toString("utf8"));
  } catch {
    throw new Error("Nieprawidłowy link");
  }
  if (raw.t !== "polonia" || !raw.c) throw new Error("Nieprawidłowy link");
  const voucherCents = Number(raw.v);
  if (!Number.isFinite(voucherCents) || voucherCents <= 0) throw new Error("Nieprawidłowy link");
  const expRaw = Number(raw.e);
  if (!Number.isFinite(expRaw) || expRaw <= 0) throw new Error("Nieprawidłowy link");
  const exp = expRaw < 1e12 ? expRaw * 1000 : expRaw;
  if (now > exp) throw new PoloniaExpiredError();
  return {
    caseRef: String(raw.c),
    voucherCents,
    paidPlnCents: raw.p ? Number(raw.p) : undefined,
    name: raw.n ? String(raw.n) : undefined,
    email: raw.m ? String(raw.m) : undefined,
    exp,
  };
}
