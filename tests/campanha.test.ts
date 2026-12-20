import { test } from "node:test";
import assert from "node:assert/strict";
import { CAMPANHA_METADATA, parseCampanhaCheckout } from "../src/lib/campanha";
import { SHOWCASE_SLUGS } from "../src/lib/half-pricing";

const delivery = {
  name: "Cliente Exemplo",
  email: "cliente@exemplo.pt",
  phone: "912345678",
  line1: "Rua Exemplo 1",
  postalCode: "1000-100",
  city: "Lisboa",
  country: "PT",
};

test("campanha pública: metadata fim-ano-50 e montra de 36, lâmpadas primeiro", () => {
  assert.equal(CAMPANHA_METADATA, "fim-ano-50");
  assert.equal(SHOWCASE_SLUGS.length, 36);
  assert.equal(SHOWCASE_SLUGS[0], "fado-wiz-a60-rgb-comando");
  assert.equal(SHOWCASE_SLUGS[9], "nuralta-painel-ripado-decorativo");
});

test("checkout campanha: 50% servidor, transporte integral, total nunca 0", () => {
  const input = parseCampanhaCheckout({
    attemptId: "tentativa-1",
    shippingMethod: "standard",
    delivery,
    items: [
      { slug: "fado-wiz-a60-rgb-comando", qty: 1 }, // 1259 → 630
      { slug: "odem-painel-ripado-acustico-teka", qty: 2 }, // 4140 → 2070 ×2
    ],
  });
  assert.equal(input.totals.productsCents, 1259 + 4140 * 2);
  assert.equal(input.totals.payableProductsCents, 630 + 2070 * 2);
  assert.equal(input.totals.discountCents, 1259 + 4140 * 2 - (630 + 2070 * 2));
  assert.equal(input.totals.shippingCents, 690);
  assert.equal(input.totals.totalCents, 630 + 2070 * 2 + 690);
  assert.ok(input.totals.totalCents > 0);
});

test("checkout campanha: modalidades de transporte €6,90/€9,90/€14,90 fora do desconto", () => {
  for (const [method, cents] of [
    ["standard", 690],
    ["rapida", 990],
    ["expressa", 1490],
  ] as const) {
    const input = parseCampanhaCheckout({
      attemptId: "tentativa-2",
      shippingMethod: method,
      delivery,
      items: [{ slug: "nuralta-estilete-retratil", qty: 1 }], // 390 → 195
    });
    assert.equal(input.totals.payableProductsCents, 195);
    assert.equal(input.totals.shippingCents, cents);
    assert.equal(input.totals.totalCents, 195 + cents);
  }
});

test("checkout campanha: rejeita carrinho vazio, slug inventado e quantidades más", () => {
  const base = { attemptId: "t", shippingMethod: "standard", delivery };
  assert.throws(() => parseCampanhaCheckout({ ...base, items: [] }));
  assert.throws(() =>
    parseCampanhaCheckout({ ...base, items: [{ slug: "nao-existe", qty: 1 }] }),
  );
  assert.throws(() =>
    parseCampanhaCheckout({
      ...base,
      items: [{ slug: "wiz-a60-rgb-comando", qty: 0 }],
    }),
  );
  assert.throws(() =>
    parseCampanhaCheckout({
      ...base,
      items: [{ slug: "wiz-a60-rgb-comando", qty: 1.5 }],
    }),
  );
  assert.throws(() =>
    parseCampanhaCheckout({
      ...base,
      shippingMethod: "gratis",
      items: [{ slug: "wiz-a60-rgb-comando", qty: 1 }],
    }),
  );
});

test("checkout campanha: preços do browser são ignorados, manda o catálogo", () => {
  const input = parseCampanhaCheckout({
    attemptId: "tentativa-3",
    shippingMethod: "rapida",
    delivery,
    items: [{ slug: "wiz-a60-rgb-comando", qty: 1, priceCents: 1 }],
    totalCents: 1,
  });
  assert.equal(input.totals.productsCents, 540);
  assert.equal(input.totals.payableProductsCents, 270);
  assert.equal(input.totals.totalCents, 270 + 990);
});

test("checkout campanha: sem attemptId ou sem entrega válida não há cobrança", () => {
  assert.throws(() =>
    parseCampanhaCheckout({
      shippingMethod: "standard",
      delivery,
      items: [{ slug: "wiz-a60-rgb-comando", qty: 1 }],
    }),
  );
  assert.throws(() =>
    parseCampanhaCheckout({
      attemptId: "t",
      shippingMethod: "standard",
      delivery: { ...delivery, email: "invalido" },
      items: [{ slug: "wiz-a60-rgb-comando", qty: 1 }],
    }),
  );
  assert.throws(() =>
    parseCampanhaCheckout({
      attemptId: "t",
      shippingMethod: "standard",
      delivery: { ...delivery, line1: "" },
      items: [{ slug: "wiz-a60-rgb-comando", qty: 1 }],
    }),
  );
});
