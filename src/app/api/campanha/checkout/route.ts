import { NextResponse } from "next/server";
import { CAMPANHA_METADATA, parseCampanhaCheckout } from "@/lib/campanha";
import { itemsSummary } from "@/lib/pricing";
import { getStripe } from "@/lib/stripe";

export const runtime = "nodejs";

// Checkout da campanha pública "Fim de Ano — 50% em tudo" (/campanha).
// Sem token: página de partilha em grupos. O servidor recalcula tudo a
// partir do catálogo hardcoded (50% por artigo via half-pricing);
// o browser só manda slugs, quantidades, modalidade e dados de entrega.
// Conta Stripe atual das env, automatic_payment_methods (MB WAY ativo
// na conta aparece no Payment Element). Transporte sempre cobrado fora
// do desconto: total nunca é 0.
export async function POST(req: Request) {
  try {
    const { items, attemptId, delivery, totals } = parseCampanhaCheckout(
      await req.json(),
    );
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
        description: "Campanha Fim de Ano — 50% em tudo + transporte",
        metadata: {
          campaign: CAMPANHA_METADATA,
          productsCents: String(totals.productsCents),
          discountCents: String(totals.discountCents),
          payableProductsCents: String(totals.payableProductsCents),
          shippingCents: String(totals.shippingCents),
          shippingMethod: totals.shippingMethod,
          deliveryEmail: delivery.email,
          items: itemsSummary(items),
        },
      },
      { idempotencyKey: `campanha-${attemptId}` },
    );
    return NextResponse.json({ clientSecret: intent.client_secret, totals });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Erro inesperado";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
