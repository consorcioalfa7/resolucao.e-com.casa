import { createHmac, timingSafeEqual } from "node:crypto";

// Token da campanha "50% em tudo por 48H" para clientes já reembolsados.
// Tipo próprio "metade": nunca é confundido com o token de resolução
// (/r/, sem campo t) nem com o "bogo" da paga-1-leva-2 (/o/).
// Expiração = momento do envio + 48H (gravada no token assinado).
export interface HalfToken {
  caseRef: string;
  orderNumber?: string; // encomenda reembolsada EC-XXXXXX
  refundedAmountCents?: number; // valor reembolsado, só contexto
  name?: string;
  email?: string;
  exp: number; // epoch ms
}

interface CompactPayload {
  t: "metade";
  c: string;
  o?: string;
  a?: number;
  n?: string;
  m?: string;
  e: number; // epoch segundos
}

function secret(): string {
  const value = process.env.LINK_SIGNING_SECRET;
  if (!value) throw new Error("LINK_SIGNING_SECRET não configurado");
  return value;
}

const b64url = (input: Buffer | string) => Buffer.from(input).toString("base64url");

export function signHalfToken(payload: HalfToken, signingSecret = secret()): string {
  const compact: CompactPayload = {
    t: "metade",
    c: payload.caseRef,
    ...(payload.orderNumber ? { o: payload.orderNumber } : {}),
    ...(payload.refundedAmountCents ? { a: payload.refundedAmountCents } : {}),
    ...(payload.name ? { n: payload.name } : {}),
    ...(payload.email ? { m: payload.email } : {}),
    e: Math.floor(payload.exp / 1000),
  };
  const body = b64url(JSON.stringify(compact));
  const sig = createHmac("sha256", signingSecret).update(body).digest();
  return `${body}.${b64url(sig)}`;
}

export class HalfExpiredError extends Error {
  constructor() {
    super("Esta oferta de 48H já terminou");
    this.name = "HalfExpiredError";
  }
}

export function verifyHalfToken(
  token: string,
  signingSecret = secret(),
  now = Date.now(),
): HalfToken {
  const [body, sig] = token.split(".");
  if (!body || !sig) throw new Error("Link inválido");
  const expected = createHmac("sha256", signingSecret).update(body).digest();
  const given = Buffer.from(sig, "base64url");
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) {
    throw new Error("Link inválido");
  }
  let raw: Record<string, unknown>;
  try {
    raw = JSON.parse(Buffer.from(body, "base64url").toString("utf8"));
  } catch {
    throw new Error("Link inválido");
  }
  if (raw.t !== "metade" || !raw.c) throw new Error("Link inválido");
  const expRaw = Number(raw.e);
  if (!Number.isFinite(expRaw) || expRaw <= 0) throw new Error("Link inválido");
  const exp = expRaw < 1e12 ? expRaw * 1000 : expRaw;
  if (now > exp) throw new HalfExpiredError();
  return {
    caseRef: String(raw.c),
    orderNumber: raw.o ? String(raw.o) : undefined,
    refundedAmountCents: raw.a ? Number(raw.a) : undefined,
    name: raw.n ? String(raw.n) : undefined,
    email: raw.m ? String(raw.m) : undefined,
    exp,
  };
}
