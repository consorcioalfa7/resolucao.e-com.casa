import { NextResponse } from "next/server";
import { computeTotals, itemsSummary, type CartItem } from "@/lib/pricing";
import { getStripe } from "@/lib/stripe";
import { verifyPoloniaToken } from "@/lib/polonia-token";
import { parseDelivery } from "@/lib/delivery";
import type { ShippingMethod } from "@/lib/catalog";

export const runtime = "nodejs";

// Checkout kampanii Polska: bon 2× (EUR) na bieżącym koncie Stripe
// E-com.casa. Serwer weryfikuje token i liczy wszystko z katalogu;
// bon pokrywa produkty, dostawa zawsze płatna, suma nigdy 0.
// Błędy dla klienta po polsku.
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
      throw new Error("Nieprawidłowa próba płatności");
    }
    const data = verifyPoloniaToken(body.token);
    const delivery = parseDelivery(body.delivery, "pl");
    let totals;
    try {
      totals = computeTotals(body.items, data.voucherCents, body.shippingMethod);
    } catch {
      throw new Error("Nieprawidłowy koszyk lub sposób dostawy");
    }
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
        description: `Bon Polska 2× ${data.caseRef} — produkty z bonu + dostawa`,
        metadata: {
          campaign: "polonia-vale-2x",
          caseRef: data.caseRef,
          paidPlnCents: String(data.paidPlnCents ?? 0),
          voucherCents: String(totals.voucherCents),
          voucherAppliedCents: String(totals.voucherAppliedCents),
          unusedVoucherCents: String(totals.unusedVoucherCents),
          productsCents: String(totals.productsCents),
          differenceCents: String(totals.differenceCents),
          shippingCents: String(totals.shippingCents),
          shippingMethod: totals.shippingMethod,
          deliveryEmail: delivery.email,
          items: itemsSummary(body.items),
        },
      },
      { idempotencyKey: `polonia-${data.caseRef}-${body.attemptId}` },
    );
    return NextResponse.json({ clientSecret: intent.client_secret, totals });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Nieoczekiwany błąd";
    const status = message.includes("wygasł") ? 410 : 400;
    return NextResponse.json({ error: message }, { status });
  }
}
