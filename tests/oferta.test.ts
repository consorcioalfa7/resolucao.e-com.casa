import { test } from "node:test";
import assert from "node:assert/strict";
import { computeOfferTotals, SHOWCASE_SLUGS } from "../src/lib/offer-pricing";
import {
  OfferExpiredError,
  signOfferToken,
  verifyOfferToken,
} from "../src/lib/offer-token";
import { verifyToken } from "../src/lib/token";
import { buildOfferEmail } from "../src/lib/email-oferta";
import { PRODUCTS } from "../src/lib/catalog";

const SECRET = "segredo-de-teste";

test("montra tem os 36 produtos, lâmpadas primeiro e instalação no fim", () => {
  assert.equal(SHOWCASE_SLUGS.length, 36);
  assert.equal(new Set(SHOWCASE_SLUGS).size, 36);
  assert.deepEqual(
    [...SHOWCASE_SLUGS].sort(),
    PRODUCTS.map((p) => p.slug).sort(),
  );
  assert.equal(SHOWCASE_SLUGS[0], "fado-wiz-a60-rgb-comando");
  assert.equal(SHOWCASE_SLUGS[1], "wiz-a60-rgb-comando");
  assert.equal(SHOWCASE_SLUGS[9], "nuralta-painel-ripado-decorativo");
  assert.ok(SHOWCASE_SLUGS.slice(-5).includes("nuralta-kit-instalacao-completo"));
});

test("BOGO par: 2× Kit FADO+WiZ paga 1", () => {
  const t = computeOfferTotals(
    [{ slug: "fado-wiz-a60-rgb-comando", qty: 2 }],
    "rapida",
  );
  assert.equal(t.productsCents, 2518);
  assert.equal(t.discountCents, 1259);
  assert.equal(t.freeCount, 1);
  assert.equal(t.totalCents, 1259 + 990);
  assert.equal(t.lines[0].freeQty, 1);
});

test("BOGO ímpar: 3 artigos, só o 2.º (menor do par) é grátis", () => {
  const t = computeOfferTotals(
    [{ slug: "nuralta-painel-ripado-decorativo", qty: 3 }],
    "standard",
  );
  assert.equal(t.discountCents, 990);
  assert.equal(t.freeCount, 1);
  assert.equal(t.payableProductsCents, 1980);
  assert.equal(t.totalCents, 1980 + 690);
});

test("BOGO mistura de preços: ordena desc, cada 2.º grátis", () => {
  // Mesa 11940, Pouf 6990, Kit 1259, WiZ 540 → grátis: Pouf + WiZ
  const t = computeOfferTotals(
    [
      { slug: "wiz-a60-rgb-comando", qty: 1 },
      { slug: "vibesdelmundo-mateu-coffee-table", qty: 1 },
      { slug: "fado-wiz-a60-rgb-comando", qty: 1 },
      { slug: "vibesdelmundo-fazar-pouf", qty: 1 },
    ],
    "expressa",
  );
  assert.equal(t.discountCents, 6990 + 540);
  assert.equal(t.freeCount, 2);
  const pouf = t.lines.find((l) => l.slug === "vibesdelmundo-fazar-pouf")!;
  assert.equal(pouf.freeQty, 1);
  assert.equal(pouf.payableCents, 0);
  assert.equal(t.totalCents, 11940 + 1259 + 1490);
});

test("BOGO total nunca é 0: transporte sempre cobrado", () => {
  for (const [method, cents] of [
    ["standard", 690],
    ["rapida", 990],
    ["expressa", 1490],
  ] as const) {
    const t = computeOfferTotals(
      [{ slug: "nuralta-estilete-retratil", qty: 2 }],
      method,
    );
    assert.equal(t.payableProductsCents, 390);
    assert.equal(t.shippingCents, cents);
    assert.ok(t.totalCents > 0);
  }
  assert.throws(() => computeOfferTotals([], "standard"));
  assert.throws(() =>
    computeOfferTotals([{ slug: "nao-existe", qty: 2 }], "standard"),
  );
});

test("token oferta válido, expirado e tipo errado", () => {
  const exp = Date.UTC(2026, 11, 19, 10, 0, 0);
  const token = signOfferToken(
    {
      caseRef: "OFE-TESTE001",
      orderNumber: "EC-000001",
      attemptedAmountCents: 5000,
      name: "Cliente Exemplo",
      email: "cliente@exemplo.pt",
      exp,
    },
    SECRET,
  );
  const verified = verifyOfferToken(token, SECRET, exp - 1000);
  assert.equal(verified.caseRef, "OFE-TESTE001");
  assert.equal(verified.email, "cliente@exemplo.pt");
  assert.throws(
    () => verifyOfferToken(token, SECRET, exp + 1000),
    OfferExpiredError,
  );
  assert.throws(() => verifyOfferToken(token, "outro-segredo", exp - 1000));
  // Token de oferta não serve como token de resolução e vice-versa.
  assert.throws(() => verifyToken(token, SECRET, exp - 1000));
});

test("email oferta é honesto: nada cobrado, sem reembolso/vale", () => {
  const email = buildOfferEmail({
    name: "Cliente Exemplo",
    caseRef: "OFE-TESTE001",
    orderNumber: "EC-000001",
    attemptedAmountCents: 5000,
    url: "https://resolucao.e-com.casa/o/exemplo",
    expiresAt: Date.UTC(2026, 11, 19, 10, 0, 0),
  });
  assert.match(email.subject, /Paga 1, leva 2/);
  assert.match(email.text, /não lhe foi cobrado nada/);
  assert.match(email.text, /transporte é sempre cobrado/);
  assert.doesNotMatch(email.text.toLowerCase(), /reembolso|vale de compra/);
  assert.equal(email.replyTo, "support@e-com.casa");
  assert.match(email.html, /Aproveitar paga 1, leva 2/);
});
