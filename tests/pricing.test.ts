import { test } from "node:test";
import assert from "node:assert/strict";
import { computeTotals, priceCart } from "../src/lib/pricing";
import { PRODUCTS } from "../src/lib/catalog";

test("catálogo tem 36 produtos e stock > 1000", () => {
  assert.equal(PRODUCTS.length, 36);
  assert.ok(PRODUCTS.every((p) => p.stock >= 1000));
});

test("total nunca é 0: carrinho abaixo do vale cobra só transporte", () => {
  const totals = computeTotals(
    [{ slug: "nuralta-estilete-retratil", qty: 1 }],
    10000,
    "standard",
  );
  assert.equal(totals.productsCents, 390);
  assert.equal(totals.differenceCents, 0);
  assert.equal(totals.totalCents, 690);
  assert.equal(totals.unusedVoucherCents, 9610);
});

test("pack €100: 10× Nuralta + kit = €109,90, diferença €9,90 + transporte", () => {
  const totals = computeTotals(
    [
      { slug: "nuralta-painel-ripado-decorativo", qty: 10 },
      { slug: "nuralta-kit-instalacao-completo", qty: 1 },
    ],
    10000,
    "standard",
  );
  assert.equal(totals.productsCents, 10990);
  assert.equal(totals.differenceCents, 990);
  assert.equal(totals.totalCents, 990 + 690);
});

test("transporte sempre cobrado nas três modalidades", () => {
  for (const [method, cents] of [
    ["standard", 690],
    ["rapida", 990],
    ["expressa", 1490],
  ] as const) {
    const totals = computeTotals(
      [{ slug: "wiz-a60-rgb-comando", qty: 1 }],
      100000,
      method,
    );
    assert.equal(totals.shippingCents, cents);
    assert.equal(totals.totalCents, cents);
    assert.ok(totals.totalCents > 0);
  }
});

test("produto desconhecido e carrinho vazio são rejeitados", () => {
  assert.throws(() => priceCart([{ slug: "nao-existe", qty: 1 }]));
  assert.throws(() => computeTotals([], 10000, "standard"));
});
