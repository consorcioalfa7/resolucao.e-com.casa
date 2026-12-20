import type { ShippingMethod } from "./catalog";
import { parseDelivery, type DeliveryDetails } from "./delivery";
import { computeHalfTotals, type HalfTotals } from "./half-pricing";
import type { CartItem } from "./pricing";

// Campanha pública "Fim de Ano — 50% em tudo" (/campanha), para partilha
// em grupos: sem token, sem caso, sem reembolso envolvido. Reutiliza o
// pricing da campanha dos 50% (half-pricing): 50% em cada artigo
// calculado no servidor a partir do catálogo, transporte sempre cobrado
// fora do desconto (€6,90/€9,90/€14,90) — total nunca é 0.
export const CAMPANHA_METADATA = "fim-ano-50";

export interface CampanhaCheckoutInput {
  items: CartItem[];
  shippingMethod: ShippingMethod;
  attemptId: string;
  delivery: DeliveryDetails;
  totals: HalfTotals;
}

/**
 * Valida o pedido de checkout da campanha pública. O browser só manda
 * slugs, quantidades, modalidade e dados de entrega — preços e desconto
 * são sempre recalculados aqui, a partir do catálogo hardcoded.
 * Lança Error com mensagem pt-PT pronta a mostrar ao cliente.
 */
export function parseCampanhaCheckout(body: unknown): CampanhaCheckoutInput {
  const b = (body ?? {}) as {
    items?: unknown;
    shippingMethod?: unknown;
    attemptId?: unknown;
    delivery?: unknown;
  };
  if (!b.attemptId || typeof b.attemptId !== "string" || b.attemptId.length > 80) {
    throw new Error("Tentativa de checkout inválida");
  }
  if (!Array.isArray(b.items) || !b.items.length) {
    throw new Error("Adicione pelo menos 1 artigo ao carrinho");
  }
  const items: CartItem[] = b.items.map((raw) => {
    const item = (raw ?? {}) as { slug?: unknown; qty?: unknown };
    if (typeof item.slug !== "string" || !item.slug) {
      throw new Error("Artigo inválido no carrinho");
    }
    const qty = Number(item.qty);
    if (!Number.isInteger(qty) || qty < 1 || qty > 1000) {
      throw new Error("Quantidade inválida no carrinho");
    }
    return { slug: item.slug, qty };
  });
  const shippingMethod = b.shippingMethod as ShippingMethod;
  const delivery = parseDelivery(b.delivery);
  // computeHalfTotals valida slugs contra o catálogo, a modalidade de
  // transporte e garante total > 0 com transporte integral.
  const totals = computeHalfTotals(items, shippingMethod);
  return { items, shippingMethod, attemptId: b.attemptId, delivery, totals };
}
