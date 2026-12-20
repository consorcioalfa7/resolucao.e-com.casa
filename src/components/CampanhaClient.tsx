"use client";

import { useMemo, useRef, useState } from "react";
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
  publishableKey: string;
}

const SHOWCASE = SHOWCASE_SLUGS.map((slug) => PRODUCT_BY_SLUG.get(slug)!).filter(Boolean);

export function CampanhaClient({ publishableKey }: Props) {
  const [cart, setCart] = useState<Record<string, number>>({});
  const [shippingMethod, setShippingMethod] = useState<ShippingMethod>("rapida");
  const [delivery, setDelivery] = useState({
    name: "",
    email: "",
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
  const heroProduct = PRODUCT_BY_SLUG.get("fado-wiz-a60-rgb-comando");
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
      const res = await fetch("/api/campanha/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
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

  return (
    <>
      <section className="hero hero-natal">
        <div className="hero-copy">
          <p className="eyebrow">🎄 E-com.casa · Campanha de Fim de Ano</p>
          <h1>50% em tudo — luz de Natal e casa acolhedora.</h1>
          <p>
            <strong>Metade do preço em todos os produtos</strong> desta
            seleção: lâmpadas e candeeiros para o ambiente de Natal,
            painéis ripados para renovar a parede sem obras e os acessórios
            de instalação. O desconto é aplicado automaticamente, artigo a
            artigo, no carrinho.
          </p>
          <p>
            Transporte sempre cobrado à parte e visível no total antes de
            pagar — standard {eur(690)}, rápida {eur(990)} ou expressa{" "}
            {eur(1490)}. Sem surpresas no checkout.
          </p>
          <ul className="trust">
            <li>🔒 Pagamento seguro processado pela Stripe — MB WAY, Multibanco ou cartão</li>
            <li>📦 Expedição confirmada por email, com rastreio real</li>
            <li>✉️ Apoio em support@e-com.casa</li>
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
          {PRODUCTS.length} produtos na seleção de Fim de Ano, todos a
          metade do preço.
        </p>
      </section>

      <section className="card checkout" id="checkout-campanha">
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
                    name="shipping-campanha"
                    checked={shippingMethod === method}
                    onChange={() => {
                      setShippingMethod(method);
                      touch();
                    }}
                    style={{ width: "auto", marginRight: 8 }}
                  />
                  {SHIPPING[method].label} · {SHIPPING[method].estimate}
                  
                </span>
                <strong>{eur(SHIPPING[method].cents)}</strong>
              </label>
            ))}
            <p style={{ color: "var(--muted)", fontSize: 14 }}>
              As entregas são feitas depois do Natal, conforme a
              modalidade escolhida e a zona de destino. Confirmamos a
              expedição real por email assim que a encomenda seguir —
              sem prazos prometidos que não possamos cumprir.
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
                <label htmlFor={`campanha-${field}`}>{label}</label>
                <input
                  id={`campanha-${field}`}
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
            <label htmlFor="campanha-country">País</label>
            <select
              id="campanha-country"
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
            🎄 Poupa <strong>{eur(totals.discountCents)}</strong> com 50% em tudo
          </span>
          <a className="btn olive btn-small" href="#checkout-campanha">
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
        Pagamento confirmado. Obrigado — confirmamos a expedição real
        por email assim que a encomenda seguir. Entregas depois do Natal,
        conforme a modalidade e a zona.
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
