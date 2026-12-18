import { test } from "node:test";
import assert from "node:assert/strict";
import {
  computeHalfTotals,
  halfUnitCents,
  SHOWCASE_SLUGS,
} from "../src/lib/half-pricing";
import {
  HalfExpiredError,
  signHalfToken,
  verifyHalfToken,
} from "../src/lib/half-token";
import { signOfferToken, verifyOfferToken } from "../src/lib/offer-token";
import { signToken, verifyToken } from "../src/lib/token";
import { buildRefundedHalfEmail } from "../src/lib/email-reembolsados";

const SECRET = "segredo-de-teste";

test("montra 50% é a mesma da paga-1-leva-2 (36, lâmpadas primeiro)", () => {
  assert.equal(SHOWCASE_SLUGS.length, 36);
  assert.equal(SHOWCASE_SLUGS[0], "fado-wiz-a60-rgb-comando");
  assert.equal(SHOWCASE_SLUGS[9], "nuralta-painel-ripado-decorativo");
});

test("50% preço par: Nuralta 9,90 € → 4,95 € por unidade", () => {
  assert.equal(halfUnitCents(990), 495);
  const t = computeHalfTotals(
    [{ slug: "nuralta-painel-ripado-decorativo", qty: 2 }],
    "standard",
  );
  assert.equal(t.productsCents, 1980);
  assert.equal(t.payableProductsCents, 990);
  assert.equal(t.discountCents, 990);
  assert.equal(t.totalCents, 990 + 690);
});

test("50% preço ímpar: meio cêntimo arredonda para cima, consistente", () => {
  // Kit FADO+WiZ 1259 → 630; FADO 839 → 420 (Math.round(unit/2))
  assert.equal(halfUnitCents(1259), 630);
  assert.equal(halfUnitCents(839), 420);
  const t = computeHalfTotals(
    [{ slug: "fado-wiz-a60-rgb-comando", qty: 3 }],
    "rapida",
  );
  assert.equal(t.lines[0].unitPayableCents, 630);
  assert.equal(t.payableProductsCents, 1890);
  assert.equal(t.discountCents, 1259 * 3 - 1890);
  assert.equal(t.totalCents, 1890 + 990);
});

test("50% mistura: cada artigo a metade, soma das linhas bate certo", () => {
  const t = computeHalfTotals(
    [
      { slug: "wiz-a60-rgb-comando", qty: 1 }, // 540 → 270
      { slug: "vibesdelmundo-mateu-coffee-table", qty: 1 }, // 11940 → 5970
      { slug: "ikea-fado-candeeiro-mesa-branco", qty: 2 }, // 839 → 420 ×2
      { slug: "odem-painel-ripado-acustico-teka", qty: 1 }, // 4140 → 2070
    ],
    "expressa",
  );
  assert.equal(t.productsCents, 540 + 11940 + 1678 + 4140);
  assert.equal(t.payableProductsCents, 270 + 5970 + 840 + 2070);
  assert.equal(t.discountCents, t.productsCents - t.payableProductsCents);
  assert.equal(
    t.lines.reduce((s, l) => s + l.payableCents, 0),
    t.payableProductsCents,
  );
  assert.equal(t.unitCount, 5);
  assert.equal(t.totalCents, t.payableProductsCents + 1490);
});

test("transporte fora do desconto e total nunca é 0", () => {
  for (const [method, cents] of [
    ["standard", 690],
    ["rapida", 990],
    ["expressa", 1490],
  ] as const) {
    const t = computeHalfTotals(
      [{ slug: "nuralta-estilete-retratil", qty: 1 }], // 390 → 195
      method,
    );
    assert.equal(t.payableProductsCents, 195);
    assert.equal(t.shippingCents, cents); // transporte integral, sem desconto
    assert.equal(t.totalCents, 195 + cents);
    assert.ok(t.totalCents > 0);
  }
  assert.throws(() => computeHalfTotals([], "standard"));
  assert.throws(() =>
    computeHalfTotals([{ slug: "nao-existe", qty: 1 }], "standard"),
  );
});

test("token metade válido, expirado e cruzado com bogo/resolução", () => {
  const exp = Date.UTC(2026, 11, 20, 10, 0, 0);
  const token = signHalfToken(
    {
      caseRef: "REE-TESTE001",
      orderNumber: "EC-000001",
      refundedAmountCents: 3975,
      name: "Cliente Exemplo",
      email: "cliente@exemplo.pt",
      exp,
    },
    SECRET,
  );
  const verified = verifyHalfToken(token, SECRET, exp - 1000);
  assert.equal(verified.caseRef, "REE-TESTE001");
  assert.equal(verified.refundedAmountCents, 3975);
  assert.throws(
    () => verifyHalfToken(token, SECRET, exp + 1000),
    HalfExpiredError,
  );
  assert.throws(() => verifyHalfToken(token, "outro-segredo", exp - 1000));
  // Token metade não serve na paga-1-leva-2 nem na resolução.
  assert.throws(() => verifyOfferToken(token, SECRET, exp - 1000));
  assert.throws(() => verifyToken(token, SECRET, exp - 1000));
  // E os outros tipos não servem aqui.
  const bogo = signOfferToken(
    { caseRef: "OFE-TESTE001", orderNumber: "EC-000001", exp },
    SECRET,
  );
  assert.throws(() => verifyHalfToken(bogo, SECRET, exp - 1000));
  const resolucao = signToken(
    {
      caseRef: "REC-TESTE001",
      orderNumber: "EC-000001",
      paidAmountCents: 3975,
      exp,
    },
    SECRET,
  );
  assert.throws(() => verifyHalfToken(resolucao, SECRET, exp - 1000));
});

test("email reembolsados: confirma reembolso, 50%, transporte, sem obrigação", () => {
  const email = buildRefundedHalfEmail({
    name: "Cliente Exemplo",
    caseRef: "REE-TESTE001",
    orderNumber: "EC-000001",
    refundedAmountCents: 3975,
    url: "https://resolucao.e-com.casa/m/exemplo",
    expiresAt: Date.UTC(2026, 11, 20, 10, 0, 0),
  });
  assert.match(email.subject, /reembolso está feito/);
  assert.match(email.subject, /50% em tudo por 48H/);
  assert.match(email.text, /Olá Cliente,/);
  assert.match(email.text, /reembolso da sua encomenda EC-000001/);
  assert.match(email.text, /foi processado/);
  assert.match(email.text, /5–10 dias úteis/);
  assert.match(email.text, /50% DE DESCONTO EM TUDO — SÓ 48H/);
  assert.match(email.text, /transporte é cobrado à parte \(standard 6,90 €, rápida 9,90 €, expressa 14,90 €\)/);
  assert.match(email.text, /Sem qualquer obrigação/);
  assert.match(email.html, /Ver produtos com 50%/);
  assert.match(email.html, /resolucao\.e-com\.casa\/images\/offers\/fado\/kit-apresentacao-v2\.png/);
  assert.match(email.html, /resolucao\.e-com\.casa\/images\/offers\/ripado\/decowall-teka\.jpg/);
  assert.equal(email.replyTo, "support@e-com.casa");
});
