import { NextResponse } from "next/server";
import { itemsSummary, type CartItem } from "@/lib/pricing";
import { computeOfferTotals } from "@/lib/offer-pricing";
import { getStripe } from "@/lib/stripe";
import { verifyOfferToken } from "@/lib/offer-token";
import { parseDelivery } from "@/lib/delivery";
import type { ShippingMethod } from "@/lib/catalog";

export const runtime = "nodejs";

// Checkout da campanha "Paga 1, leva 2 — 24H". O servidor verifica o
// token assinado (inclui a expiração de 24H) e calcula tudo a partir do
// catálogo hardcoded; o browser só manda slugs, quantidades, modalidade
// e dados de entrega. Transporte sempre cobrado: total nunca é 0.
export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      token: string;
      items: CartItem[];
      shippingMethod: ShippingMethod;
      attemptId: string;
      delivery?: unknown;
    };
    if (!body.attemptId || typeof body.attemptId !== "string") {
      throw new Error("Tentativa de checkout inválida");
    }
    const offer = verifyOfferToken(body.token);
    const delivery = parseDelivery(body.delivery);
    const totals = computeOfferTotals(body.items, body.shippingMethod);
    const freeItems = totals.lines
      .filter((l) => l.freeQty > 0)
      .map((l) => `${l.freeQty}x ${l.slug} (grátis)`)
      .join(", ")
      .slice(0, 500);
    const stripe = getStripe();
    const intent = await stripe.paymentIntents.create(
      {
        amount: totals.totalCents,
        currency: "eur",
        automatic_payment_methods: { enabled: true },
        receipt_email: delivery.email,
        shipping: {
          name: delivery.name,
          phone: delivery.phone,
          address: {
            line1: delivery.line1,
            line2: delivery.line2,
            postal_code: delivery.postalCode,
            city: delivery.city,
            country: delivery.country,
          },
        },
        description: `Paga 1 leva 2 24H ${offer.caseRef} — produtos com oferta + transporte`,
        metadata: {
          campaign: "paga1-leva2-24h",
          caseRef: offer.caseRef,
          orderNumber: offer.orderNumber ?? "",
          productsCents: String(totals.productsCents),
          discountCents: String(totals.discountCents),
          shippingCents: String(totals.shippingCents),
          shippingMethod: totals.shippingMethod,
          deliveryEmail: delivery.email,
          items: itemsSummary(body.items),
          freeItems,
        },
      },
      { idempotencyKey: `oferta-${offer.caseRef}-${body.attemptId}` },
    );
    return NextResponse.json({ clientSecret: intent.client_secret, totals });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Erro inesperado";
    const status = message.includes("terminou") ? 410 : 400;
    return NextResponse.json({ error: message }, { status });
  }
}
