import { test } from "node:test";
import assert from "node:assert/strict";
import { mapChargeToPrefill } from "../src/lib/prefill";
import { buildResolutionEmail } from "../src/lib/email-template";
import { signToken, verifyToken, VOUCHER_DEADLINE } from "../src/lib/token";
import { createHmac } from "node:crypto";

test("token v2 compacto verifica e é mais curto que v1", () => {
  const payload = {
    caseRef: "REC-2026-0001", orderNumber: "EC-000001",
    paidAmountCents: 5000, chargeId: "ch_test_exemplo",
    name: "Cliente Exemplo", email: "cliente@exemplo.pt",
    exp: VOUCHER_DEADLINE,
  };
  const token = signToken(payload, "segredo-de-teste");
  const body = JSON.parse(Buffer.from(token.split(".")[0], "base64url").toString());
  assert.deepEqual(Object.keys(body).sort(), ["a","c","ch","e","m","n","o"]);
  const v = verifyToken(token, "segredo-de-teste", Date.UTC(2026, 11, 20));
  assert.equal(v.name, "Cliente Exemplo");
  assert.equal(v.email, "cliente@exemplo.pt");
  assert.equal(v.exp, VOUCHER_DEADLINE);
});

test("token v1 antigo continua a verificar", () => {
  const v1 = { caseRef: "REC-2026-0009", orderNumber: "EC-000009",
    paidAmountCents: 3500, exp: VOUCHER_DEADLINE };
  const body = Buffer.from(JSON.stringify(v1)).toString("base64url");
  const sig = createHmac("sha256", "segredo-de-teste").update(body).digest("base64url");
  const v = verifyToken(`${body}.${sig}`, "segredo-de-teste", Date.UTC(2026, 11, 20));
  assert.equal(v.caseRef, "REC-2026-0009");
  assert.equal(v.paidAmountCents, 3500);
});

test("prefill mapeia billing/shipping da cobrança, com fallback do token", () => {
  const charge = {
    receipt_email: "recibo@exemplo.pt",
    billing_details: { name: "Nome Faturação", email: "fat@exemplo.pt",
      phone: "+351910000000",
      address: { line1: "Rua A 1", postal_code: "1000-100", city: "Lisboa", country: "pt" } },
    shipping: { name: "Nome Entrega", phone: "+351920000000",
      address: { line1: "Rua B 2", line2: "2º Dto", postal_code: "4050-200", city: "Porto", country: "PT" } },
  };
  const p = mapChargeToPrefill(charge, { name: "Token", email: "token@exemplo.pt" });
  assert.equal(p.name, "Nome Entrega");
  assert.equal(p.email, "fat@exemplo.pt");
  assert.equal(p.phone, "+351920000000");
  assert.equal(p.line1, "Rua B 2");
  assert.equal(p.city, "Porto");
  const fallback = mapChargeToPrefill(null, { name: "Token", email: "token@exemplo.pt" });
  assert.equal(fallback.name, "Token");
  assert.equal(fallback.country, "PT");
});

test("email tem botão, link curto, prazos e transporte visível", () => {
  const email = buildResolutionEmail({
    name: "Cliente Exemplo", caseRef: "REC-2026-0001",
    orderNumber: "EC-000001", paidAmountCents: 5000,
    url: "https://resolucao.e-com.casa/r/abc.def",
  });
  assert.equal(email.replyTo, "support@e-com.casa");
  assert.match(email.html, /Escolher a minha resolução/);
  assert.match(email.html, /resolucao\.e-com\.casa\/r\/abc\.def/);
  assert.match(email.html, /24 de dezembro/);
  assert.match(email.text, /transporte é sempre cobrado/);
  assert.match(email.subject, /EC-000001/);
});
