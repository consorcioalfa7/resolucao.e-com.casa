import { test } from "node:test";
import assert from "node:assert/strict";
import {
  PoloniaExpiredError,
  signPoloniaToken,
  verifyPoloniaToken,
  voucherEurCentsFromPln,
} from "../src/lib/polonia-token";
import { verifyHalfToken } from "../src/lib/half-token";
import { computeTotals } from "../src/lib/pricing";
import { buildPoloniaEmail } from "../src/lib/email-polonia";
import { PRODUCT_NAMES_PL, SHOWCASE_SLUGS } from "../src/lib/polonia";
import { PRODUCTS } from "../src/lib/catalog";
import { parseDelivery } from "../src/lib/delivery";

const SECRET = "segredo-de-teste";
const EXP = Date.parse("2026-12-24T23:59:59Z");

test("conversão PLN→EUR vale 2× à taxa 4.4434", () => {
  // 196 PLN → 392/4.4434 = 88,22 € (8822 cêntimos, arredondado)
  assert.equal(voucherEurCentsFromPln(196), Math.round((392 / 4.4434) * 100));
  assert.equal(voucherEurCentsFromPln(110), Math.round((220 / 4.4434) * 100));
  assert.throws(() => voucherEurCentsFromPln(0));
});

test("token polonia assina/verifica e expira", () => {
  const token = signPoloniaToken(
    { caseRef: "POL-TESTE", voucherCents: 8822, paidPlnCents: 19600, name: "Jan Kowalski", email: "jan@example.pl", exp: EXP },
    SECRET,
  );
  const data = verifyPoloniaToken(token, SECRET, EXP - 1000);
  assert.equal(data.caseRef, "POL-TESTE");
  assert.equal(data.voucherCents, 8822);
  assert.equal(data.paidPlnCents, 19600);
  assert.throws(() => verifyPoloniaToken(token, SECRET, EXP + 1000), PoloniaExpiredError);
  assert.throws(() => verifyPoloniaToken(token, "outro-segredo", EXP - 1000));
});

test("token polonia não é aceite como metade e vice-versa", () => {
  const token = signPoloniaToken({ caseRef: "POL-X", voucherCents: 1000, exp: EXP }, SECRET);
  assert.throws(() => verifyHalfToken(token, SECRET, EXP - 1000));
});

test("vale cobre produtos, transporte sempre cobrado, total nunca 0", () => {
  const t = computeTotals([{ slug: "wiz-a60-rgb-comando", qty: 1 }], 8822, "standard");
  assert.equal(t.voucherAppliedCents, 540);
  assert.equal(t.unusedVoucherCents, 8822 - 540);
  assert.equal(t.totalCents, 690);
  const over = computeTotals([{ slug: "vibesdelmundo-mateu-coffee-table", qty: 1 }], 8822, "expressa");
  assert.equal(over.differenceCents, 11940 - 8822);
  assert.equal(over.totalCents, 11940 - 8822 + 1490);
});

test("montra 36 lâmpadas primeiro e nomes polacos completos", () => {
  assert.equal(SHOWCASE_SLUGS.length, 36);
  assert.equal(SHOWCASE_SLUGS[0], "fado-wiz-a60-rgb-comando");
  for (const prod of PRODUCTS) assert.ok(PRODUCT_NAMES_PL[prod.slug], prod.slug);
});

test("email polaco: transparência, sem promessa de reembolso, transporte visível", () => {
  const email = buildPoloniaEmail({
    name: "Jan Kowalski", caseRef: "POL-TESTE", paidPlnCents: 19600,
    voucherCents: 8822, url: "https://resolucao.e-com.casa/p/abc.def", expiresAt: EXP,
  });
  assert.match(email.subject, /przeprosiny/);
  assert.match(email.text, /Odpowiedzialność za działania naszego usługodawcy/);
  assert.match(email.text, /konto usługodawcy płatniczego zostało zamknięte/);
  assert.match(email.text, /6,90/);
  assert.match(email.text, /14,90/);
  assert.match(email.html, /Wykorzystaj bon/);
  assert.doesNotMatch(email.text, /zwrot.*zrealizowany|reembolso/i);
});

test("erros de entrega em polaco", () => {
  assert.throws(() => parseDelivery({}, "pl"), /imię i nazwisko/);
  assert.throws(
    () => parseDelivery({ name: "Jan Kowalski", email: "jan@example.pl", phone: "600100200", line1: "ul. Długa 1", postalCode: "00-001", city: "Warszawa", country: "PL" }, "pl") && parseDelivery({ name: "Jan" }, "pl"),
    /e-mail/,
  );
});
