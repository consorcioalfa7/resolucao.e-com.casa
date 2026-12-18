import { createHmac, timingSafeEqual } from "node:crypto";

// Token da campanha "Paga 1, leva 2 — 24H" (recuperação honesta de
// pagamentos não concluídos). Tipo próprio "bogo" para nunca ser
// confundido com o token de resolução/vale: quem recebe NUNCA pagou,
// não há reembolso nem vale em dobro associados a este link.
// Expiração = momento do envio + 24H (gravada no token assinado).
export interface OfferToken {
  caseRef: string; // OFE-XXXXXXXX (referência da campanha)
  orderNumber?: string; // encomenda tentada EC-XXXXXX (opcional)
  attemptedAmountCents?: number; // valor tentado, só contexto
  name?: string;
  email?: string;
  exp: number; // epoch ms
}

interface CompactPayload {
  t: "bogo";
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

export function signOfferToken(payload: OfferToken, signingSecret = secret()): string {
  const compact: CompactPayload = {
    t: "bogo",
    c: payload.caseRef,
    ...(payload.orderNumber ? { o: payload.orderNumber } : {}),
    ...(payload.attemptedAmountCents ? { a: payload.attemptedAmountCents } : {}),
    ...(payload.name ? { n: payload.name } : {}),
    ...(payload.email ? { m: payload.email } : {}),
    e: Math.floor(payload.exp / 1000),
  };
  const body = b64url(JSON.stringify(compact));
  const sig = createHmac("sha256", signingSecret).update(body).digest();
  return `${body}.${b64url(sig)}`;
}

export class OfferExpiredError extends Error {
  constructor() {
    super("Esta oferta de 24H já terminou");
    this.name = "OfferExpiredError";
  }
}

export function verifyOfferToken(
  token: string,
  signingSecret = secret(),
  now = Date.now(),
): OfferToken {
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
  if (raw.t !== "bogo" || !raw.c) throw new Error("Link inválido");
  const expRaw = Number(raw.e);
  if (!Number.isFinite(expRaw) || expRaw <= 0) throw new Error("Link inválido");
  const exp = expRaw < 1e12 ? expRaw * 1000 : expRaw;
  if (now > exp) throw new OfferExpiredError();
  return {
    caseRef: String(raw.c),
    orderNumber: raw.o ? String(raw.o) : undefined,
    attemptedAmountCents: raw.a ? Number(raw.a) : undefined,
    name: raw.n ? String(raw.n) : undefined,
    email: raw.m ? String(raw.m) : undefined,
    exp,
  };
}
