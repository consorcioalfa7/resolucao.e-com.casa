import { getStripe } from "./stripe";

export interface AdminRow {
  kind: "pagamento" | "reembolso";
  id: string;
  caseRef: string;
  orderNumber: string;
  amountCents: number;
  status: string;
  created: string;
  detail: string;
  delivery: string;
}

// Sem DB: estado lido diretamente da Stripe, filtrado por metadata caseRef.
export async function listResolutionRows(): Promise<AdminRow[]> {
  const stripe = getStripe();
  const [intents, refunds] = await Promise.all([
    stripe.paymentIntents.list({ limit: 100 }),
    stripe.refunds.list({ limit: 100 }),
  ]);
  const rows: AdminRow[] = [];
  for (const pi of intents.data) {
    if (!pi.metadata?.caseRef) continue;
    rows.push({
      kind: "pagamento",
      id: pi.id,
      caseRef: pi.metadata.caseRef,
      orderNumber: pi.metadata.orderNumber ?? "",
      amountCents: pi.amount_received || pi.amount,
      status: pi.status,
      created: new Date(pi.created * 1000).toISOString(),
      detail: pi.metadata.items ?? "",
      delivery: [
        pi.shipping?.name,
        pi.shipping?.address?.line1,
        pi.shipping?.address?.line2,
        pi.shipping?.address?.postal_code && pi.shipping?.address?.city
          ? `${pi.shipping.address.postal_code} ${pi.shipping.address.city}`
          : pi.shipping?.address?.city,
        pi.shipping?.address?.country,
        pi.shipping?.phone,
        pi.metadata.deliveryEmail ?? pi.receipt_email,
        pi.metadata.shippingMethod,
      ]
        .filter(Boolean)
        .join(" · "),
    });
  }
  for (const refund of refunds.data) {
    if (!refund.metadata?.caseRef) continue;
    rows.push({
      kind: "reembolso",
      id: refund.id,
      caseRef: refund.metadata.caseRef,
      orderNumber: refund.metadata.orderNumber ?? "",
      amountCents: refund.amount,
      status: refund.status ?? "",
      created: new Date(refund.created * 1000).toISOString(),
      detail: "",
      delivery: "",
    });
  }
  return rows.sort((a, b) => b.created.localeCompare(a.created));
}

export function rowsToCsv(rows: AdminRow[]): string {
  const esc = (v: string) => `"${v.replace(/"/g, '""')}"`;
  const header =
    "tipo,id,caseRef,orderNumber,valor_eur,estado,data,detalhe,entrega";
  const lines = rows.map((r) =>
    [
      r.kind,
      r.id,
      r.caseRef,
      r.orderNumber,
      (r.amountCents / 100).toFixed(2),
      r.status,
      r.created,
      r.detail,
      r.delivery,
    ]
      .map((v) => esc(String(v)))
      .join(","),
  );
  return [header, ...lines].join("\n");
}
