import { PRODUCT_BY_SLUG, SHIPPING, type ShippingMethod } from "./catalog";

export interface CartItem {
  slug: string;
  qty: number;
}

export interface Totals {
  productsCents: number;
  voucherCents: number;
  voucherAppliedCents: number;
  unusedVoucherCents: number;
  differenceCents: number;
  shippingCents: number;
  shippingMethod: ShippingMethod;
  totalCents: number;
}

export function priceCart(items: CartItem[]): number {
  let cents = 0;
  for (const item of items) {
    const product = PRODUCT_BY_SLUG.get(item.slug);
    if (!product) throw new Error(`Produto desconhecido: ${item.slug}`);
    if (!Number.isInteger(item.qty) || item.qty < 1 || item.qty > 1000) {
      throw new Error(`Quantidade inválida para ${item.slug}`);
    }
    cents += product.priceCents * item.qty;
  }
  return cents;
}

/**
 * Regras fechadas:
 * - vale = 2× valor pago, reutilizável até expirar;
 * - transporte sempre cobrado, fora do vale;
 * - total nunca pode ser 0 (o transporte garante-o).
 */
export function computeTotals(
  items: CartItem[],
  voucherCents: number,
  shippingMethod: ShippingMethod,
): Totals {
  if (!items.length) throw new Error("Carrinho vazio");
  const shipping = SHIPPING[shippingMethod];
  if (!shipping) throw new Error("Modalidade de transporte inválida");
  const productsCents = priceCart(items);
  const voucherAppliedCents = Math.min(voucherCents, productsCents);
  const differenceCents = productsCents - voucherAppliedCents;
  const totalCents = differenceCents + shipping.cents;
  if (totalCents <= 0) throw new Error("Total tem de ser superior a 0");
  return {
    productsCents,
    voucherCents,
    voucherAppliedCents,
    unusedVoucherCents: Math.max(0, voucherCents - productsCents),
    differenceCents,
    shippingCents: shipping.cents,
    shippingMethod,
    totalCents,
  };
}

export function itemsSummary(items: CartItem[]): string {
  return items.map((i) => `${i.qty}x ${i.slug}`).join(", ").slice(0, 500);
}
