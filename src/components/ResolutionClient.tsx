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
  PACKS,
  PRODUCTS,
  PRODUCT_BY_SLUG,
  SHIPPING,
  type Category,
  type ShippingMethod,
} from "@/lib/catalog";
import { computeTotals, priceCart, type CartItem } from "@/lib/pricing";
import { eur } from "@/lib/format";
import { ProductThumb } from "./ProductThumb";

interface Props {
  token: string;
  caseRef: string;
  orderNumber: string;
  paidAmountCents: number;
  customerName?: string;
  prefill?: {
    name: string; email: string; phone: string; line1: string;
    line2: string; postalCode: string; city: string; country: string;
  };
  publishableKey: string;
}

type Filter = "todos" | Category;

export function ResolutionClient({
  token,
  caseRef,
  orderNumber,
  paidAmountCents,
  customerName,
  prefill,
  publishableKey,
}: Props) {
  const voucherCents = paidAmountCents * 2;
  const [choice, setChoice] = useState<"reembolso" | "vale" | null>(null);
  const [filter, setFilter] = useState<Filter>("todos");
  const [cart, setCart] = useState<Record<string, number>>({});
  const [shippingMethod, setShippingMethod] = useState<ShippingMethod>("standard");
  const [delivery, setDelivery] = useState({
    name: prefill?.name ?? "",
    email: prefill?.email ?? "",
    phone: prefill?.phone ?? "",
    line1: prefill?.line1 ?? "",
    line2: prefill?.line2 ?? "",
    postalCode: prefill?.postalCode ?? "",
    city: prefill?.city ?? "",
    country: prefill?.country || "PT",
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
      return computeTotals(items, voucherCents, shippingMethod);
    } catch {
      return null;
    }
  }, [items, voucherCents, shippingMethod]);

  const hasRipados = items.some(
    (i) => PRODUCT_BY_SLUG.get(i.slug)?.category === "ripados",
  );
  const kitInCart = (cart[KIT_SLUG] ?? 0) > 0;

  function setQty(slug: string, qty: number) {
    setClientSecret(null);
    attemptId.current = crypto.randomUUID();
    setCart((prev) => ({ ...prev, [slug]: Math.max(0, Math.min(1000, qty)) }));
  }

  function applyPack(packItems: CartItem[]) {
    setClientSecret(null);
    attemptId.current = crypto.randomUUID();
    setCart(Object.fromEntries(packItems.map((i) => [i.slug, i.qty])));
    setChoice("vale");
  }

  async function requestRefund() {
    setBusy(true);
    setMessage(null);
    try {
      const res = await fetch("/api/refund", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token }),
      });
      const data = await res.json();
      setMessage(data.message ?? data.error ?? "Pedido registado.");
    } finally {
      setBusy(false);
    }
  }

  async function startCheckout() {
    setBusy(true);
    setMessage(null);
    try {
      const res = await fetch("/api/checkout", {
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

  const visible = PRODUCTS.filter(
    (prod) => filter === "todos" || prod.category === filter,
  );

  const firstName = (customerName ?? "").trim().split(" ")[0];
  const step = !choice ? 1 : totals ? 3 : 2;
  const heroProduct = PRODUCT_BY_SLUG.get("nuralta-painel-ripado-decorativo");

  return (
    <>
      <section className="hero">
        <div className="hero-copy">
          <p className="eyebrow">Caso {caseRef} · Encomenda {orderNumber}</p>
          <h1>{firstName ? `${firstName}, pedimos desculpa` : "Pedimos desculpa"} — e queremos resolver.</h1>
          <p>
            A sua encomenda de <strong>{eur(paidAmountCents)}</strong> apareceu
            como «entregue» sem ter chegado. Escolha o reembolso integral ou
            um vale de <strong>{eur(voucherCents)}</strong> para produtos como
            o painel ripado Nuralta e acessórios de instalação.
          </p>
          <ul className="trust">
            <li>🔒 Pagamento seguro processado pela Stripe</li>
            <li>📦 Envio com rastreio real, confirmado por email</li>
            <li>✉️ Apoio em support@e-com.casa com a referência do seu caso</li>
          </ul>
        </div>
        <div className="hero-media" aria-hidden>
          {heroProduct && (
            <ProductThumb name={heroProduct.name} image={heroProduct.image} />
          )}
        </div>
      </section>

      <ol className="steps" aria-label="Passos da resolução">
        {["Escolha", "Produtos", "Entrega e pagamento"].map((label, i) => (
          <li key={label} className={step === i + 1 ? "active" : step > i + 1 ? "done" : ""}>
            <span>{i + 1}</span> {label}
          </li>
        ))}
      </ol>
      <section className="card">
        <h2>1 · A sua escolha</h2>
        <p>
          Nos últimos meses, problemas logísticos e de aprovisionamento fizeram
          com que algumas encomendas aparecessem como «entregues» sem terem
          chegado. Lamentamos sinceramente. Para a sua encomenda de{" "}
          <strong>{eur(paidAmountCents)}</strong>, escolha uma das opções:
        </p>
        <div className="choice-grid">
          <button
            type="button"
            className={`choice ${choice === "reembolso" ? "selected" : ""}`}
            onClick={() => setChoice("reembolso")}
          >
            <p className="eyebrow">Opção 1</p>
            <p className="big">{eur(paidAmountCents)}</p>
            <p>
              <strong>Reembolso integral</strong> para o método de pagamento
              original.
            </p>
          </button>
          <button
            type="button"
            className={`choice ${choice === "vale" ? "selected" : ""}`}
            onClick={() => setChoice("vale")}
          >
            <p className="eyebrow">Opção 2</p>
            <p className="big">{eur(voucherCents)}</p>
            <p>
              <strong>Vale de compra em dobro</strong>, utilizável até 24 de
              dezembro às 23h59 (Lisboa) nos produtos abaixo. O transporte é
              sempre cobrado à parte.
            </p>
          </button>
        </div>
        <p style={{ color: "var(--muted)", fontSize: 14 }}>
          Faça a sua escolha até 23 de dezembro. Entregas depois do Natal,
          conforme a modalidade e a zona — sem prazos simulados: confirmamos a
          expedição real por email.
        </p>
        {message && <p className="ok">{message}</p>}
      </section>

      {choice === "reembolso" && (
        <section className="card">
          <h2>Confirmar reembolso de {eur(paidAmountCents)}</h2>
          <p>
            O valor volta ao método de pagamento original e pode demorar 5–10
            dias úteis a aparecer, conforme o banco.
          </p>
          <button className="btn" disabled={busy} onClick={requestRefund}>
            {busy ? "A processar…" : "Confirmar reembolso"}
          </button>
        </section>
      )}

      {choice === "vale" && (
        <>
          <section className="card">
            <h2>2 · Packs sugeridos para o seu vale de {eur(voucherCents)}</h2>
            <div className="grid">
              {PACKS.map((pack) => {
                const packCents = priceCart(pack.items);
                const diff = Math.max(0, packCents - voucherCents);
                return (
                  <article key={pack.title} className="product">
                    <div className="body">
                      <h3>{pack.title}</h3>
                      <p style={{ margin: 0, color: "var(--muted)", fontSize: 14 }}>
                        {pack.items
                          .map(
                            (i) =>
                              `${i.qty}× ${PRODUCT_BY_SLUG.get(i.slug)?.name}`,
                          )
                          .join(" + ")}
                      </p>
                      <p style={{ margin: 0 }}>
                        Vale {eur(voucherCents)} + pagas {eur(diff)} + transporte
                      </p>
                      <button
                        className="btn olive"
                        onClick={() => applyPack(pack.items)}
                      >
                        Usar este pack
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>

          <section>
            <h2>2 · Produtos elegíveis</h2>
            <div className="tabs">
              {(
                [
                  ["todos", "Todos"],
                  ["ripados", "Ripados"],
                  ["casa", "Casa"],
                  ["instalacao", "Para instalar e dar o toque final"],
                ] as [Filter, string][]
              ).map(([value, label]) => (
                <button
                  key={value}
                  className={`tab ${filter === value ? "active" : ""}`}
                  onClick={() => setFilter(value)}
                >
                  {label}
                </button>
              ))}
            </div>
            <div className="grid">
              {visible.map((prod) => (
                <article key={prod.slug} className="product">
                  <div className="thumb">
                    <ProductThumb name={prod.name} image={prod.image} />
                  </div>
                  <div className="body">
                    <h3>{prod.name}</h3>
                    <p className="price">{eur(prod.priceCents)}</p>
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
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </section>

          <section className="card checkout">
            <h2>3 · Entrega e pagamento</h2>
            {hasRipados && !kitInCart && (
              <p className="warn">
                Vai instalar painéis? O{" "}
                <strong>Kit de Instalação Completo ({eur(1090)})</strong> traz
                cola, aplicador, guia e x-ato.{" "}
                <button
                  className="btn ghost"
                  onClick={() => setQty(KIT_SLUG, 1)}
                >
                  + Adicionar kit
                </button>
              </p>
            )}
            {!totals ? (
              <p>Adicione produtos para ver o resumo.</p>
            ) : (
              <>
                <div className="progress" aria-hidden>
                  <div
                    style={{
                      width: `${Math.min(100, (totals.productsCents / voucherCents) * 100)}%`,
                    }}
                  />
                </div>
                {totals.unusedVoucherCents > 0 ? (
                  <p>
                    Faltam <strong>{eur(totals.unusedVoucherCents)}</strong>{" "}
                    para aproveitar todo o seu vale — está a deixar{" "}
                    {eur(totals.unusedVoucherCents)} por usar nesta encomenda.
                  </p>
                ) : (
                  <p>Vale totalmente aproveitado nesta encomenda.</p>
                )}
                <div className="summary-row">
                  <span>Produtos</span>
                  <span>{eur(totals.productsCents)}</span>
                </div>
                <div className="summary-row">
                  <span>Vale aplicado</span>
                  <span>−{eur(totals.voucherAppliedCents)}</span>
                </div>
                <div className="summary-row">
                  <span>Diferença</span>
                  <span>{eur(totals.differenceCents)}</span>
                </div>
                <h3>Transporte (sempre cobrado, fora do vale)</h3>
                {(Object.keys(SHIPPING) as ShippingMethod[]).map((method) => (
                  <label
                    key={method}
                    className={`shipping-option ${shippingMethod === method ? "selected" : ""}`}
                  >
                    <span>
                      <input
                        type="radio"
                        name="shipping"
                        checked={shippingMethod === method}
                        onChange={() => {
                          setShippingMethod(method);
                          setClientSecret(null);
                          attemptId.current = crypto.randomUUID();
                        }}
                        style={{ width: "auto", marginRight: 8 }}
                      />
                      {SHIPPING[method].label} · {SHIPPING[method].estimate}
                    </span>
                    <strong>{eur(SHIPPING[method].cents)}</strong>
                  </label>
                ))}
                <div className="summary-row total">
                  <span>Total a pagar</span>
                  <span>{eur(totals.totalCents)}</span>
                </div>
                <h3>Dados de entrega</h3>
                <p style={{ color: "var(--muted)", fontSize: 14 }}>
                  {prefill && (prefill.name || prefill.line1)
                    ? "Pré-preenchemos com os dados da sua encomenda original — confirme ou corrija antes de pagar."
                    : "Confirmamos a morada antes do pagamento para a expedição real sair sem atrasos."}
                </p>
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
                    <label htmlFor={`delivery-${field}`}>{label}</label>
                    <input
                      id={`delivery-${field}`}
                      type={type}
                      autoComplete={autoComplete}
                      required={field !== "line2"}
                      value={delivery[field]}
                      onChange={(e) => {
                        setDelivery((prev) => ({
                          ...prev,
                          [field]: e.target.value,
                        }));
                        setClientSecret(null);
                        attemptId.current = crypto.randomUUID();
                      }}
                    />
                  </div>
                ))}
                <label htmlFor="delivery-country">País</label>
                <select
                  id="delivery-country"
                  autoComplete="country"
                  value={delivery.country}
                  onChange={(e) => {
                    setDelivery((prev) => ({
                      ...prev,
                      country: e.target.value,
                    }));
                    setClientSecret(null);
                    attemptId.current = crypto.randomUUID();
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
                {!clientSecret ? (
                  <p style={{ marginTop: 18 }}>
                    <button
                      className="btn olive"
                      disabled={busy}
                      onClick={startCheckout}
                    >
                      {busy
                        ? "A preparar pagamento…"
                        : `Pagar ${eur(totals.totalCents)}`}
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
          {totals && (
            <div className="mobile-total" role="status">
              <span>Vale {eur(totals.voucherAppliedCents)} aplicado</span>
              <strong>Total {eur(totals.totalCents)}</strong>
            </div>
          )}
        </>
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
    const { error: confirmError, paymentIntent } =
      await stripe.confirmPayment({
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
        Pagamento confirmado. Obrigado — vamos preparar a sua encomenda e
        confirmar a expedição real por email.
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
        Pagamento seguro processado pela Stripe. Nunca cobramos 0 €: o
        transporte é sempre pago.
      </p>
    </div>
  );
}
