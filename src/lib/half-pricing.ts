import { PRODUCT_BY_SLUG, SHIPPING, type ShippingMethod } from "./catalog";
import { priceCart, type CartItem } from "./pricing";

export type { CartItem };

// A montra é a mesma da campanha paga-1-leva-2 (lâmpadas primeiro,
// ripados intercalados, instalação no fim) — reutilizada, não copiada.
export { SHOWCASE_SLUGS } from "./offer-pricing";

export interface HalfLine {
  slug: string;
  qty: number;
  unitCents: number;
  unitPayableCents: number; // metade do unitário, arredondado ao cêntimo
  lineCents: number;
  payableCents: number;
  discountCents: number;
}

export interface HalfTotals {
  productsCents: number;
  discountCents: number; // poupança de 50% nos produtos
  payableProductsCents: number;
  shippingCents: number;
  shippingMethod: ShippingMethod;
  totalCents: number;
  unitCount: number;
  lines: HalfLine[];
}

/**
 * 50% em cada artigo, calculado no servidor a partir do catálogo.
 * Arredondamento consistente: o preço a pagar por unidade é
 * Math.round(unitCents / 2) — meio cêntimo arredonda para cima
 * (ex.: 12,59 € → 6,30 €; 8,39 € → 4,20 €; 9,90 € → 4,95 €).
 * O desconto de cada linha é lineCents − payableCents, por isso a
 * soma das linhas bate sempre certo com o total.
 * Transporte sempre cobrado e fora do desconto — total nunca é 0.
 */
export function halfUnitCents(unitCents: number): number {
  return Math.round(unitCents / 2);
}

export function computeHalfTotals(
  items: CartItem[],
  shippingMethod: ShippingMethod,
): HalfTotals {
  if (!items.length) throw new Error("Carrinho vazio");
  const shipping = SHIPPING[shippingMethod];
  if (!shipping) throw new Error("Modalidade de transporte inválida");
  const productsCents = priceCart(items); // valida slugs e quantidades

  const lines: HalfLine[] = items.map((item) => {
    const unitCents = PRODUCT_BY_SLUG.get(item.slug)!.priceCents;
    const unitPayableCents = halfUnitCents(unitCents);
    const lineCents = unitCents * item.qty;
    const payableCents = unitPayableCents * item.qty;
    return {
      slug: item.slug,
      qty: item.qty,
      unitCents,
      unitPayableCents,
      lineCents,
      payableCents,
      discountCents: lineCents - payableCents,
    };
  });

  const payableProductsCents = lines.reduce((s, l) => s + l.payableCents, 0);
  const discountCents = productsCents - payableProductsCents;
  const totalCents = payableProductsCents + shipping.cents;
  if (totalCents <= 0) throw new Error("Total tem de ser superior a 0");
  return {
    productsCents,
    discountCents,
    payableProductsCents,
    shippingCents: shipping.cents,
    shippingMethod,
    totalCents,
    unitCount: items.reduce((s, i) => s + i.qty, 0),
    lines,
  };
}
