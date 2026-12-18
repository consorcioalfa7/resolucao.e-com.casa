import { test } from "node:test";
import assert from "node:assert/strict";
import { signToken, verifyToken, VOUCHER_DEADLINE } from "../src/lib/token";

const SECRET = "segredo-de-teste";
const payload = {
  caseRef: "REC-2026-0001",
  orderNumber: "EC-000001",
  paidAmountCents: 5000,
  chargeId: "ch_test_exemplo",
  exp: VOUCHER_DEADLINE,
};

test("token válido verifica e devolve o payload", () => {
  const token = signToken(payload, SECRET);
  const verified = verifyToken(token, SECRET, Date.UTC(2026, 11, 20));
  assert.equal(verified.caseRef, "REC-2026-0001");
  assert.equal(verified.paidAmountCents, 5000);
});

test("token adulterado é rejeitado", () => {
  const token = signToken(payload, SECRET);
  const [body, sig] = token.split(".");
  const forgedBody = Buffer.from(
    JSON.stringify({ ...payload, paidAmountCents: 999999 }),
  ).toString("base64url");
  assert.throws(() => verifyToken(`${forgedBody}.${sig}`, SECRET));
  assert.throws(() => verifyToken(`${body}.assinatura-falsa`, SECRET));
  assert.throws(() => verifyToken(token, "outro-segredo"));
});

test("token expirado é rejeitado", () => {
  const token = signToken(payload, SECRET);
  assert.throws(() =>
    verifyToken(token, SECRET, VOUCHER_DEADLINE + 1000),
  );
});
