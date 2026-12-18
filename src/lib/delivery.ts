export interface DeliveryDetails {
  name: string;
  email: string;
  phone: string;
  line1: string;
  line2?: string;
  postalCode: string;
  city: string;
  country: string;
}

const clean = (v: unknown, max = 200) =>
  typeof v === "string" ? v.trim().slice(0, max) : "";

// Sem morada de entrega não há expedição possível: validar no servidor
// antes de criar qualquer cobrança, para nunca repetir "pago sem entrega".
export function parseDelivery(input: unknown): DeliveryDetails {
  const d = (input ?? {}) as Record<string, unknown>;
  const delivery: DeliveryDetails = {
    name: clean(d.name, 120),
    email: clean(d.email, 160),
    phone: clean(d.phone, 40),
    line1: clean(d.line1),
    line2: clean(d.line2) || undefined,
    postalCode: clean(d.postalCode, 20),
    city: clean(d.city, 100),
    country: clean(d.country, 2).toUpperCase(),
  };
  if (delivery.name.length < 2) throw new Error("Indique o nome de entrega.");
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(delivery.email))
    throw new Error("Indique um email válido para confirmação e expedição.");
  if (delivery.phone.replace(/\D/g, "").length < 6)
    throw new Error("Indique um telefone de contacto para a entrega.");
  if (delivery.line1.length < 4) throw new Error("Indique a morada de entrega.");
  if (!delivery.postalCode) throw new Error("Indique o código postal.");
  if (!delivery.city) throw new Error("Indique a localidade.");
  if (!/^[A-Z]{2}$/.test(delivery.country))
    throw new Error("Indique o país de entrega.");
  return delivery;
}

export function deliverySummary(d: DeliveryDetails): string {
  return [
    d.name,
    d.line1,
    d.line2,
    `${d.postalCode} ${d.city}`,
    d.country,
    d.phone,
    d.email,
  ]
    .filter(Boolean)
    .join(" · ");
}
