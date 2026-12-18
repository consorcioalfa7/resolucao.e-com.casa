import assert from "node:assert/strict";
import test from "node:test";
import { parseDelivery } from "../src/lib/delivery";

const valid = {
  name: "Maria Exemplo",
  email: "maria@example.pt",
  phone: "+351 912 345 678",
  line1: "Rua das Flores 10",
  postalCode: "4050-262",
  city: "Porto",
  country: "pt",
};

test("aceita morada completa e normaliza país", () => {
  assert.equal(parseDelivery(valid).country, "PT");
});

test("recusa checkout sem morada de entrega", () => {
  assert.throws(() => parseDelivery({ ...valid, line1: "" }), /morada/);
  assert.throws(() => parseDelivery(undefined), /nome/);
});
