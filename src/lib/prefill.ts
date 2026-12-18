import type { CaseToken } from "./token";
import { getStripe } from "./stripe";

// Pré-preenchimento dos dados de entrega com o que já conhecemos do cliente.
// Fonte preferencial: billing/shipping details da cobrança original na
// Stripe (só a do próprio token — nunca dados de outro caso). Sem chave
// Stripe ou sem cobrança, usa nome/email que venham no token v2.
// Tudo editável pelo cliente antes de pagar.

export interface Prefill {
  name: string;
  email: string;
  phone: string;
  line1: string;
  line2: string;
  postalCode: string;
  city: string;
  country: string;
}

export const EMPTY_PREFILL: Prefill = {
  name: "",
  email: "",
  phone: "",
  line1: "",
  line2: "",
  postalCode: "",
  city: "",
  country: "PT",
};

interface StripeAddressLike {
  line1?: string | null;
  line2?: string | null;
  postal_code?: string | null;
  city?: string | null;
  country?: string | null;
}

export interface ChargeLike {
  receipt_email?: string | null;
  billing_details?: {
    name?: string | null;
    email?: string | null;
    phone?: string | null;
    address?: StripeAddressLike | null;
  } | null;
  shipping?: {
    name?: string | null;
    phone?: string | null;
    address?: StripeAddressLike | null;
  } | null;
}

const s = (v?: string | null) => (typeof v === "string" ? v.trim() : "");

export function mapChargeToPrefill(
  charge: ChargeLike | null | undefined,
  token: Pick<CaseToken, "name" | "email">,
): Prefill {
  const billing = charge?.billing_details ?? {};
  const shipping = charge?.shipping ?? {};
  const addr = shipping.address ?? billing.address ?? {};
  return {
    name: s(shipping.name) || s(billing.name) || s(token.name),
    email: s(billing.email) || s(charge?.receipt_email) || s(token.email),
    phone: s(shipping.phone) || s(billing.phone),
    line1: s(addr.line1),
    line2: s(addr.line2),
    postalCode: s(addr.postal_code),
    city: s(addr.city),
    country: (s(addr.country) || "PT").toUpperCase(),
  };
}

export async function fetchPrefill(token: CaseToken): Promise<Prefill> {
  const fallback = mapChargeToPrefill(null, token);
  if (!process.env.STRIPE_SECRET_KEY) return fallback;
  if (!token.chargeId && !token.paymentIntentId) return fallback;
  try {
    const stripe = getStripe();
    let charge: ChargeLike | null = null;
    if (token.chargeId) {
      charge = (await stripe.charges.retrieve(token.chargeId)) as ChargeLike;
    } else if (token.paymentIntentId) {
      const pi = await stripe.paymentIntents.retrieve(token.paymentIntentId, {
        expand: ["latest_charge"],
      });
      const latest = pi.latest_charge;
      if (latest && typeof latest === "object") charge = latest as ChargeLike;
      if (!charge && pi.shipping) {
        charge = { shipping: pi.shipping, receipt_email: pi.receipt_email };
      }
    }
    return mapChargeToPrefill(charge, token);
  } catch {
    // Prefill é conveniência, nunca bloqueio: sem dados, formulário vazio.
    return fallback;
  }
}
