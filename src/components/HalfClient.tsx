"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { loadStripe } from "@stripe/stripe-js";
import {
  Elements,
  PaymentElement,
  useElements,
  useStripe,
} from "@stripe/react-stripe-js";
import {
  KIT_SLUG,
  PRODUCTS,
  PRODUCT_BY_SLUG,
  SHIPPING,
  type ShippingMethod,
} from "@/lib/catalog";
import {
  computeHalfTotals,
  halfUnitCents,
  SHOWCASE_SLUGS,
} from "@/lib/half-pricing";
import type { CartItem } from "@/lib/pricing";
import { eur } from "@/lib/format";
import { ProductThumb } from "./ProductThumb";

interface Props {
  token: string;
  caseRef: string;
  orderNumber?: string;
  refundedAmountCents?: number;
  customerName?: string;
  customerEmail?: string;
  expiresAt: number; // epoch ms — prazo real gravado no token (envio + 48H)
  publishableKey: string;
}

const SHOWCASE = SHOWCASE_SLUGS.map((slug) => PRODUCT_BY_SLUG.get(slug)!).filter(Boolean);

function useCountdown(expiresAt: number) {
  const [remaining, setRemaining] = useState(() => Math.max(0, expiresAt - Date.now()));
  useEffect(() => {
    const tick = () => setRemaining(Math.max(0, expiresAt - Date.now()));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [expiresAt]);
  const totalSeconds = Math.floor(remaining / 1000);
  const pad = (n: number) => String(n).padStart(2, "0");
  return {
    ended: remaining <= 0,
    label: `${pad(Math.floor(totalSeconds / 3600))}:${pad(Math.floor((totalSeconds % 3600) / 60))}:${pad(totalSeconds % 60)}`,
  };
}

export function HalfClient({
  token,
  caseRef,
  orderNumber,
  refundedAmountCents,
  customerName,
  customerEmail,
  expiresAt,
  publishableKey,
}: Props) {
  const countdown = useCountdown(expiresAt);
  const [cart, setCart] = useState<Record<string, number>>({});
  const [shippingMethod, setShippingMethod] = useState<ShippingMethod>("rapida");
  const [delivery, setDelivery] = useState({
    name: customerName ?? "",
    email: customerEmail ?? "",
    phone: "",
    line1: "",
    line2: "",
    postalCode: "",
    city: "",
    country: "PT",
  });
  const [clientSecret, setClientSecret] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const attemptId = useRef(crypto.randomUUID());

  const items: CartItem[] = useMemo(
    () =>
      Object.entries(cart)
        .filter(([, qty]) => qty > 0)
        .map(([slug, qty]) => ({ slug, qty })),
    [cart],
  );
  const totals = useMemo(() => {
    if (!items.length) return null;
    try {
      return computeHalfTotals(items, shippingMethod);
    } catch {
      return null;
    }
  }, [items, shippingMethod]);

  const hasRipados = items.some(
    (i) => PRODUCT_BY_SLUG.get(i.slug)?.category === "ripados",
  );
  const kitInCart = (cart[KIT_SLUG] ?? 0) > 0;
  const firstName = (customerName ?? "").trim().split(" ")[0];
  const heroProduct = PRODUCT_BY_SLUG.get("fado-wiz-a60-rgb-comando");
  const deadlineLabel = new Date(expiresAt).toLocaleString("pt-PT", {
    timeZone: "Europe/Lisbon",
    day: "numeric",
    month: "long",
    hour: "2-digit",
    minute: "2-digit",
  });

  function touch() {
    setClientSecret(null);
    attemptId.current = crypto.randomUUID();
  }
  function setQty(slug: string, qty: number) {
    touch();
    setCart((prev) => ({ ...prev, [slug]: Math.max(0, Math.min(1000, qty)) }));
  }

  async function startCheckout() {
    setBusy(true);
    setMessage(null);
    try {
      const res = await fetch("/api/metade/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          token,
          items,
          shippingMethod,
          attemptId: attemptId.current,
          delivery,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Erro no checkout");
      setClientSecret(data.clientSecret);
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Erro no checkout");
    } finally {
      setBusy(false);
    }
  }

  if (countdown.ended) {
    return (
      <section className="card">
        <h1>Esta oferta de 48H já terminou</h1>
        <p>
          O seu reembolso fica na mesma feito. Se ainda quiser comprar ou
          tiver alguma dúvida, escreva-nos para{" "}
          <a href="mailto:support@e-com.casa">support@e-com.casa</a> — respondemos
          com a referência {caseRef}.
        </p>
      </section>
    );
  }

  return (
    <>
      <section className="hero hero-natal">
        <div className="hero-copy">
          <p className="eyebrow">
            🎄 Boas festas
            {orderNumber ? ` · Reembolso da encomenda ${orderNumber} processado` : " · O seu reembolso está feito"}
          </p>
          <h1>
            {firstName ? `${firstName}, 50% em tudo` : "50% em tudo"} — só 48H.
          </h1>
          <p>
            Confirmamos: o reembolso
            {orderNumber ? ` da sua encomenda ${orderNumber}` : ""}
            {refundedAmountCents ? ` (${eur(refundedAmountCents)})` : ""} foi
            processado para o método de pagamento original e pode demorar{" "}
            <strong>5–10 dias úteis</strong> a aparecer, conforme o banco.
            Pedimos desculpa, outra vez, pelo transtorno.
          </p>
          <p>
            Para reconquistar a sua confiança, oferecemos-lhe{" "}
            <strong>metade do preço em todos os produtos</strong> — luz de
            Natal, casa acolhedora e painéis ripados incluídos.{" "}
            <strong>Sem qualquer obrigação</strong>: se preferir não comprar,
            o reembolso fica na mesma feito.
          </p>
          <p className="countdown" role="timer" aria-label="Tempo restante da oferta">
            Termina em <strong>{countdown.label}</strong>
            <span> · {deadlineLabel} (Lisboa)</span>
          </p>
          <ul className="trust">
            <li>🔒 Pagamento seguro processado pela Stripe</li>
            <li>📦 Produção e expedição prioritárias, com rastreio real confirmado por email</li>
            <li>✉️ Apoio em support@e-com.casa · referência {caseRef}</li>
          </ul>
        </div>
        <div className="hero-media" aria-hidden>
          {heroProduct && (
            <ProductThumb name={heroProduct.name} image={heroProduct.image} />
          )}
        </div>
      </section>

      <ol className="steps" aria-label="Como funciona">
        {["Escolha os artigos", "50% aplicado em cada um", "Entrega e pagamento"].map(
          (label, i) => (
            <li key={label} className={totals ? (i < 2 ? "done" : "active") : i === 0 ? "active" : ""}>
              <span>{i + 1}</span> {label}
            </li>
          ),
        )}
      </ol>

      <section>
        <h2>Montra de Natal — 50% em tudo</h2>
        <p style={{ color: "var(--muted)" }}>
          Misture como quiser: lâmpadas, candeeiros, ripados e acessórios.
          Cada artigo fica a metade do preço, aplicado automaticamente no
          carrinho. Transporte sempre cobrado à parte e visível no total —
          sem surpresas.
        </p>
        <div className="grid">
          {SHOWCASE.map((prod) => (
            <article key={prod.slug} className="product">
              <div className="thumb">
                <span className="bogo-badge">−50%</span>
                <ProductThumb name={prod.name} image={prod.image} />
              </div>
              <div className="body">
                <h3>{prod.name}</h3>
                <p className="price">
                  {eur(halfUnitCents(prod.priceCents))}{" "}
                  <s className="strike">{eur(prod.priceCents)}</s>{" "}
                  <span className="price-note">−50%</span>
                </p>
                <div className="qty">
                  <button
                    aria-label={`Retirar ${prod.name}`}
                    onClick={() => setQty(prod.slug, (cart[prod.slug] ?? 0) - 1)}
                  >
                    −
                  </button>
                  <strong>{cart[prod.slug] ?? 0}</strong>
                  <button
                    aria-label={`Adicionar ${prod.name}`}
                    onClick={() => setQty(prod.slug, (cart[prod.slug] ?? 0) + 1)}
                  >
                    +
                  </button>
                  {(cart[prod.slug] ?? 0) === 0 && (
                    <button className="btn olive btn-small" onClick={() => setQty(prod.slug, 1)}>
                      Adicionar a metade
                    </button>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
        <p style={{ color: "var(--muted)", fontSize: 13 }}>
          {PRODUCTS.length} produtos na seleção. Stock vigiado durante a
          campanha; produção própria permite repor quantidades.
        </p>
      </section>

      <section className="card checkout" id="checkout-metade">
        <h2>Entrega e pagamento</h2>
        {hasRipados && !kitInCart && (
          <p className="warn">
            Vai instalar painéis? Junte o{" "}
            <strong>Kit de Instalação Completo a {eur(halfUnitCents(1090))}</strong>{" "}
            (metade de {eur(1090)}).{" "}
            <button className="btn ghost" onClick={() => setQty(KIT_SLUG, 1)}>
              + Adicionar kit
            </button>
          </p>
        )}
        {!totals ? (
          <p>Adicione pelo menos 1 artigo para ver o total com 50% aplicado.</p>
        ) : (
          <>
            <p className="ok">
              50% aplicado em {totals.unitCount} artigo(s) — está a poupar{" "}
              <strong>{eur(totals.discountCents)}</strong>.
            </p>
            {totals.lines.map((line) => {
              const prod = PRODUCT_BY_SLUG.get(line.slug)!;
              return (
                <div className="summary-row" key={line.slug}>
                  <span>
                    {line.qty}× {prod.name}{" "}
                    <span className="free-tag">−50%</span>
                  </span>
                  <span>
                    <s className="strike">{eur(line.lineCents)}</s>{" "}
                    {eur(line.payableCents)}
                  </span>
                </div>
              );
            })}
            <div className="summary-row">
              <span>Poupança de 50%</span>
              <span>−{eur(totals.discountCents)}</span>
            </div>
            <h3>Transporte (sempre cobrado, fora do desconto)</h3>
            {(Object.keys(SHIPPING) as ShippingMethod[]).map((method) => (
              <label
                key={method}
                className={`shipping-option ${shippingMethod === method ? "selected" : ""}`}
              >
                <span>
                  <input
                    type="radio"
                    name="shipping-metade"
                    checked={shippingMethod === method}
                    onChange={() => {
                      setShippingMethod(method);
                      touch();
                    }}
                    style={{ width: "auto", marginRight: 8 }}
                  />
                  {SHIPPING[method].label} · {SHIPPING[method].estimate}
                  {method !== "standard" && " · prioridade para entrega ainda este ano, conforme a zona"}
                </span>
                <strong>{eur(SHIPPING[method].cents)}</strong>
              </label>
            ))}
            <p style={{ color: "var(--muted)", fontSize: 14 }}>
              Encomendas dentro das 48H entram em produção e expedição
              prioritárias. A entrega ainda este ano aplica-se às modalidades
              rápida e expressa, conforme a zona; na standard não a
              garantimos. Confirmamos a expedição real por email.
            </p>
            <div className="summary-row total">
              <span>Total a pagar</span>
              <span>{eur(totals.totalCents)}</span>
            </div>
            <h3>Dados de entrega</h3>
            {(
              [
                ["name", "Nome completo", "text", "name"],
                ["email", "Email para confirmação", "email", "email"],
                ["phone", "Telefone", "tel", "tel"],
                ["line1", "Morada", "text", "street-address"],
                ["line2", "Complemento (opcional)", "text", "address-line2"],
                ["postalCode", "Código postal", "text", "postal-code"],
                ["city", "Localidade", "text", "address-level2"],
              ] as const
            ).map(([field, label, type, autoComplete]) => (
              <div key={field}>
                <label htmlFor={`metade-${field}`}>{label}</label>
                <input
                  id={`metade-${field}`}
                  type={type}
                  autoComplete={autoComplete}
                  required={field !== "line2"}
                  value={delivery[field]}
                  onChange={(e) => {
                    setDelivery((prev) => ({ ...prev, [field]: e.target.value }));
                    touch();
                  }}
                />
              </div>
            ))}
            <label htmlFor="metade-country">País</label>
            <select
              id="metade-country"
              autoComplete="country"
              value={delivery.country}
              onChange={(e) => {
                setDelivery((prev) => ({ ...prev, country: e.target.value }));
                touch();
              }}
            >
              <option value="PT">Portugal</option>
              <option value="ES">Espanha</option>
              <option value="FR">França</option>
              <option value="DE">Alemanha</option>
              <option value="BE">Bélgica</option>
              <option value="NL">Países Baixos</option>
              <option value="LU">Luxemburgo</option>
              <option value="IT">Itália</option>
              <option value="GB">Reino Unido</option>
              <option value="IE">Irlanda</option>
              <option value="CH">Suíça</option>
            </select>
            {message && <p className="warn">{message}</p>}
            {!clientSecret ? (
              <p style={{ marginTop: 18 }}>
                <button className="btn olive" disabled={busy} onClick={startCheckout}>
                  {busy ? "A preparar pagamento…" : `Pagar ${eur(totals.totalCents)}`}
                </button>
              </p>
            ) : (
              <Elements
                stripe={loadStripe(publishableKey)}
                options={{ clientSecret, locale: "pt" }}
              >
                <PaymentForm totalCents={totals.totalCents} />
              </Elements>
            )}
          </>
        )}
      </section>

      {totals && totals.discountCents > 0 && (
        <div className="savings-bar" role="status">
          <span>
            🎄 Poupa <strong>{eur(totals.discountCents)}</strong> · termina em {countdown.label}
          </span>
          <a className="btn olive btn-small" href="#checkout-metade">
            Total {eur(totals.totalCents)} →
          </a>
        </div>
      )}
    </>
  );
}

function PaymentForm({ totalCents }: { totalCents: number }) {
  const stripe = useStripe();
  const elements = useElements();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  async function pay() {
    if (!stripe || !elements) return;
    setBusy(true);
    setError(null);
    const { error: submitError } = await elements.submit();
    if (submitError) {
      setError(submitError.message ?? "Verifique os dados de pagamento.");
      setBusy(false);
      return;
    }
    const { error: confirmError, paymentIntent } = await stripe.confirmPayment({
      elements,
      redirect: "if_required",
    });
    if (confirmError) {
      setError(confirmError.message ?? "Pagamento não concluído.");
    } else if (paymentIntent?.status === "succeeded") {
      setDone(true);
    }
    setBusy(false);
  }

  if (done) {
    return (
      <p className="ok">
        Pagamento confirmado. Obrigado — a sua encomenda entra em produção e
        expedição prioritárias e confirmamos o envio real por email.
      </p>
    );
  }
  return (
    <div style={{ marginTop: 18 }}>
      <PaymentElement />
      {error && <p className="warn">{error}</p>}
      <p style={{ marginTop: 16 }}>
        <button className="btn olive" disabled={busy || !stripe} onClick={pay}>
          {busy ? "A pagar…" : `Confirmar pagamento de ${eur(totalCents)}`}
        </button>
      </p>
      <p style={{ color: "var(--muted)", fontSize: 13 }}>
        Pagamento seguro processado pela Stripe. O transporte é sempre pago;
        o total nunca é 0 €.
      </p>
    </div>
  );
}
