import { PRODUCT_BY_SLUG, SHIPPING, type ShippingMethod } from "./catalog";
import { priceCart, type CartItem } from "./pricing";

export type { CartItem };

// Montra de Natal da campanha: luz/presente primeiro, casa acolhedora,
// ripados intercalados (Nuralta à frente), instalação no fim.
export const SHOWCASE_SLUGS: string[] = [
  "fado-wiz-a60-rgb-comando",
  "wiz-a60-rgb-comando",
  "calex-calex-smart-led-strip-3m-rgbic",
  "ikea-fado-candeeiro-mesa-branco",
  "calex-calex-modena-wall-light-26cm-black",
  "calex-calex-ceiling-light-30cm-12w-600lm-2700k-walnut",
  "calex-bundle-product-8",
  "vibesdelmundo-fazar-pouf",
  "vibesdelmundo-mateu-coffee-table",
  // Ripados intercalados por preço/formato
  "nuralta-painel-ripado-decorativo",
  "odem-painel-ripado-acustico-teka",
  "odem-painel-ripado-ps-anti-humidade",
  "woodupp-akupixel-acoustic-panel-natural-wood-classic-oak-black-felt-60-x-60-cm",
  "odem-painel-ripado-acustico-carvalho-negro",
  "odem-painel-ripado-ps-anti-humidade-160x2800mm-branco-pintavel",
  "odem-painel-ripado-wpc-exterior-copy",
  "odem-painel-ripado-acustico-odem-decowall-60x60cm",
  "odem-painel-ripado-ps-anti-humidade-160x2800mm-madeira-fundo-preto",
  "woodupp-akupanel-acoustic-panel-wood-like-southern-oak-grey-felt-240-x-60-cm",
  "odem-painel-ripado-acustico-odem-decowall-branco-60x240cm",
  "odem-painel-ripado-ps-anti-humidade-160x2800mm-madeira-fundo-preto-copy",
  "odem-painel-ripado-acustico-carvalho-rustico",
  "odem-painel-ripado-ps-anti-humidade-200x2800mm-branco-pintavel",
  "odem-painel-ripado-acustico-odem-decowall-cinza-60x240cm",
  "odem-painel-ripado-acustico-carvalho",
  "odem-painel-ripado-acustico-odem-decowall-preto-60x240cm",
  "odem-painel-ripado-acustico-odem-decowall-verde-60x240cm",
  "odem-painel-ripado-wpc-exterior-copy-2",
  "odem-painel-ripado-wpc-exterior-copy-3",
  "odem-terminal-para-painel-ripado-wpc",
  "odem-terminal-externo-para-painel-ripado-wpc",
  // Instalação / toque final
  "nuralta-kit-instalacao-completo",
  "nuralta-fita-led-rgb-3m",
  "nuralta-cola-montagem-500g",
  "nuralta-aplicador-cola-reutilizavel",
  "nuralta-estilete-retratil",
];

export interface OfferLine {
  slug: string;
  qty: number;
  freeQty: number;
  unitCents: number;
  lineCents: number;
  payableCents: number;
}

export interface OfferTotals {
  productsCents: number;
  discountCents: number; // poupança BOGO
  payableProductsCents: number;
  shippingCents: number;
  shippingMethod: ShippingMethod;
  totalCents: number;
  unitCount: number;
  freeCount: number;
  lines: OfferLine[];
}

/**
 * Paga 1, leva 2 em todos os produtos: preços unitários ordenados de
 * forma decrescente, cada 2.º artigo (igual ou de menor valor) é oferta.
 * Transporte sempre cobrado e fora da oferta — total nunca é 0.
 */
export function computeOfferTotals(
  items: CartItem[],
  shippingMethod: ShippingMethod,
): OfferTotals {
  if (!items.length) throw new Error("Carrinho vazio");
  const shipping = SHIPPING[shippingMethod];
  if (!shipping) throw new Error("Modalidade de transporte inválida");
  const productsCents = priceCart(items); // valida slugs e quantidades

  const units: { slug: string; unitCents: number }[] = [];
  for (const item of items) {
    const unitCents = PRODUCT_BY_SLUG.get(item.slug)!.priceCents;
    for (let i = 0; i < item.qty; i++) units.push({ slug: item.slug, unitCents });
  }
  units.sort((a, b) => b.unitCents - a.unitCents);

  const freeBySlug = new Map<string, number>();
  let discountCents = 0;
  units.forEach((unit, index) => {
    if (index % 2 === 1) {
      discountCents += unit.unitCents;
      freeBySlug.set(unit.slug, (freeBySlug.get(unit.slug) ?? 0) + 1);
    }
  });

  const lines: OfferLine[] = items.map((item) => {
    const unitCents = PRODUCT_BY_SLUG.get(item.slug)!.priceCents;
    const freeQty = freeBySlug.get(item.slug) ?? 0;
    return {
      slug: item.slug,
      qty: item.qty,
      freeQty,
      unitCents,
      lineCents: unitCents * item.qty,
      payableCents: unitCents * (item.qty - freeQty),
    };
  });

  const payableProductsCents = productsCents - discountCents;
  const totalCents = payableProductsCents + shipping.cents;
  if (totalCents <= 0) throw new Error("Total tem de ser superior a 0");
  return {
    productsCents,
    discountCents,
    payableProductsCents,
    shippingCents: shipping.cents,
    shippingMethod,
    totalCents,
    unitCount: units.length,
    freeCount: Math.floor(units.length / 2),
    lines,
  };
}
