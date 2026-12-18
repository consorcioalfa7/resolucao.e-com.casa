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
const MESSAGES = {
  pt: ["Indique o nome de entrega.","Indique um email válido para confirmação e expedição.","Indique um telefone de contacto para a entrega.","Indique a morada de entrega.","Indique o código postal.","Indique a localidade.","Indique o país de entrega."],
  pl: ["Proszę podać imię i nazwisko do dostawy.","Proszę podać prawidłowy adres e-mail do potwierdzenia i wysyłki.","Proszę podać numer telefonu do dostawy.","Proszę podać adres dostawy.","Proszę podać kod pocztowy.","Proszę podać miejscowość.","Proszę podać kraj dostawy."],
} as const;

export function parseDelivery(input: unknown, locale: "pt" | "pl" = "pt"): DeliveryDetails {
  const msg = MESSAGES[locale];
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
  if (delivery.name.length < 2) throw new Error(msg[0]);
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(delivery.email))
    throw new Error(msg[1]);
  if (delivery.phone.replace(/\D/g, "").length < 6)
    throw new Error(msg[2]);
  if (delivery.line1.length < 4) throw new Error(msg[3]);
  if (!delivery.postalCode) throw new Error(msg[4]);
  if (!delivery.city) throw new Error(msg[5]);
  if (!/^[A-Z]{2}$/.test(delivery.country))
    throw new Error(msg[6]);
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
