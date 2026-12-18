"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { loadStripe } from "@stripe/stripe-js";
import { Elements, PaymentElement, useElements, useStripe } from "@stripe/react-stripe-js";
import { KIT_SLUG, PRODUCTS, PRODUCT_BY_SLUG, SHIPPING, type ShippingMethod } from "@/lib/catalog";
import { computeTotals, type CartItem } from "@/lib/pricing";
import { eurPl, plnPl, productNamePl, SHIPPING_PL, SHOWCASE_SLUGS } from "@/lib/polonia";
import { ProductThumb } from "./ProductThumb";

interface Props {
  token: string;
  caseRef: string;
  voucherCents: number;
  paidPlnCents?: number;
  customerName?: string;
  customerEmail?: string;
  expiresAt: number;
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
  const s = Math.floor(remaining / 1000);
  const pad = (n: number) => String(n).padStart(2, "0");
  return {
    ended: remaining <= 0,
    label: `${Math.floor(s / 86400)}d ${pad(Math.floor((s % 86400) / 3600))}:${pad(Math.floor((s % 3600) / 60))}:${pad(s % 60)}`,
  };
}

export function PoloniaClient({ token, caseRef, voucherCents, paidPlnCents, customerName, customerEmail, expiresAt, publishableKey }: Props) {
  const countdown = useCountdown(expiresAt);
  const [cart, setCart] = useState<Record<string, number>>({});
  const [shippingMethod, setShippingMethod] = useState<ShippingMethod>("rapida");
  const [delivery, setDelivery] = useState({
    name: customerName ?? "", email: customerEmail ?? "", phone: "",
    line1: "", line2: "", postalCode: "", city: "", country: "PL",
  });
  const [clientSecret, setClientSecret] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const attemptId = useRef(crypto.randomUUID());

  const items: CartItem[] = useMemo(
    () => Object.entries(cart).filter(([, q]) => q > 0).map(([slug, qty]) => ({ slug, qty })),
    [cart],
  );
  const totals = useMemo(() => {
    if (!items.length) return null;
    try { return computeTotals(items, voucherCents, shippingMethod); } catch { return null; }
  }, [items, voucherCents, shippingMethod]);

  const hasPanels = items.some((i) => PRODUCT_BY_SLUG.get(i.slug)?.category === "ripados");
  const kitInCart = (cart[KIT_SLUG] ?? 0) > 0;
  const firstName = (customerName ?? "").trim().split(" ")[0];
  const heroProduct = PRODUCT_BY_SLUG.get("fado-wiz-a60-rgb-comando");
  const deadlineLabel = new Date(expiresAt).toLocaleString("pl-PL", {
    timeZone: "Europe/Lisbon", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit",
  });
  const voucherPct = totals ? Math.min(100, Math.round((totals.voucherAppliedCents / voucherCents) * 100)) : 0;

  function touch() { setClientSecret(null); attemptId.current = crypto.randomUUID(); }
  function setQty(slug: string, qty: number) {
    touch();
    setCart((prev) => ({ ...prev, [slug]: Math.max(0, Math.min(1000, qty)) }));
  }

  async function startCheckout() {
    setBusy(true); setMessage(null);
    try {
      const res = await fetch("/api/polonia/checkout", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, items, shippingMethod, attemptId: attemptId.current, delivery }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Błąd płatności");
      setClientSecret(data.clientSecret);
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Błąd płatności");
    } finally { setBusy(false); }
  }

  if (countdown.ended) {
    return (
      <section className="card">
        <h1>Ten bon już wygasł</h1>
        <p>Prosimy napisać na <a href="mailto:support@e-com.casa">support@e-com.casa</a> z numerem sprawy {caseRef} — pomożemy.</p>
      </section>
    );
  }

  return (
    <>
      <section className="hero hero-natal">
        <div className="hero-copy">
          <p className="eyebrow">🎄 Wesołych Świąt · E-com.casa</p>
          <h1>{firstName ? `${firstName}, przepraszamy` : "Przepraszamy"} — Państwa bon to {eurPl(voucherCents)}.</h1>
          <p>
            Zakup dokonany za pośrednictwem naszego usługodawcy płatniczego nie został
            zrealizowany tak, jak powinien. <strong>Odpowiedzialność za działania naszego
            usługodawcy spoczywa na nas</strong> i nie zamierzamy się od niej uchylać.
          </p>
          <p>
            Dlatego otrzymują Państwo bon o wartości <strong>dwukrotności zapłaconej kwoty</strong>
            {paidPlnCents ? <> ({plnPl(paidPlnCents)} → {eurPl(voucherCents)})</> : null},
            do wykorzystania wielokrotnie do {deadlineLabel} (czas Lizbony).
            Zwrotu środków w tej chwili nie możemy zrealizować, ponieważ konto
            usługodawcy zostało zamknięte — pracujemy nad rozwiązaniem i poinformujemy
            o postępach. Bon działa od razu.
          </p>
          <p className="countdown" role="timer" aria-label="Pozostały czas ważności bonu">
            Bon ważny jeszcze <strong>{countdown.label}</strong><span> · do {deadlineLabel} (Lizbona)</span>
          </p>
          <ul className="trust">
            <li>🔒 Bezpieczna płatność obsługiwana przez Stripe</li>
            <li>📦 Wysyłka potwierdzana e-mailem, z prawdziwym śledzeniem przesyłki</li>
            <li>✉️ Pomoc: support@e-com.casa · numer sprawy {caseRef}</li>
          </ul>
        </div>
        <div className="hero-media" aria-hidden>
          {heroProduct && <ProductThumb name={productNamePl(heroProduct.slug, heroProduct.name)} image={heroProduct.image} />}
        </div>
      </section>

      <ol className="steps" aria-label="Jak to działa">
        {["Wybierz produkty", "Bon pokrywa produkty", "Dostawa i płatność"].map((label, i) => (
          <li key={label} className={totals ? (i < 2 ? "done" : "active") : i === 0 ? "active" : ""}>
            <span>{i + 1}</span> {label}
          </li>
        ))}
      </ol>

      <section>
        <h2>Wybierz produkty za bon {eurPl(voucherCents)}</h2>
        <p style={{ color: "var(--muted)" }}>
          Lampy świąteczne, przytulny dom i panele lamelowe. Bon pokrywa produkty;
          koszt dostawy jest zawsze naliczany osobno i widoczny w sumie — bez niespodzianek.
          Jeśli koszyk jest mniejszy niż bon, reszta zostaje do wykorzystania do terminu ważności.
        </p>
        {totals && (
          <div aria-label="Wykorzystanie bonu" style={{ margin: "12px 0" }}>
            <div style={{ height: 10, background: "var(--border, #e7ded2)", borderRadius: 999, overflow: "hidden" }}>
              <div style={{ height: "100%", width: `${voucherPct}%`, background: "#5b6236" }} />
            </div>
            <p style={{ fontSize: 14, color: "var(--muted)" }}>
              Z bonu wykorzystano {eurPl(totals.voucherAppliedCents)} z {eurPl(voucherCents)}
              {totals.unusedVoucherCents > 0 && <> · pozostaje {eurPl(totals.unusedVoucherCents)}</>}
            </p>
          </div>
        )}
        <div className="grid">
          {SHOWCASE.map((prod) => {
            const namePl = productNamePl(prod.slug, prod.name);
            return (
              <article key={prod.slug} className="product">
                <div className="thumb">
                  <span className="bogo-badge">bon</span>
                  <ProductThumb name={namePl} image={prod.image} />
                </div>
                <div className="body">
                  <h3>{namePl}</h3>
                  <p className="price">{eurPl(prod.priceCents)}</p>
                  <div className="qty">
                    <button aria-label={`Usuń ${namePl}`} onClick={() => setQty(prod.slug, (cart[prod.slug] ?? 0) - 1)}>−</button>
                    <strong>{cart[prod.slug] ?? 0}</strong>
                    <button aria-label={`Dodaj ${namePl}`} onClick={() => setQty(prod.slug, (cart[prod.slug] ?? 0) + 1)}>+</button>
                    {(cart[prod.slug] ?? 0) === 0 && (
                      <button className="btn olive btn-small" onClick={() => setQty(prod.slug, 1)}>Dodaj za bon</button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
        <p style={{ color: "var(--muted)", fontSize: 13 }}>{PRODUCTS.length} produktów w ofercie. Stan magazynowy monitorowany podczas kampanii.</p>
      </section>

      <section className="card checkout" id="checkout-polonia">
        <h2>Dostawa i płatność</h2>
        {hasPanels && !kitInCart && (
          <p className="warn">
            Montują Państwo panele? Warto dodać <strong>kompletny zestaw montażowy za {eurPl(1090)}</strong>.{" "}
            <button className="btn ghost" onClick={() => setQty(KIT_SLUG, 1)}>+ Dodaj zestaw</button>
          </p>
        )}
        {!totals ? (
          <p>Dodaj co najmniej 1 produkt, aby zobaczyć sumę z bonem.</p>
        ) : (
          <>
            {items.map((item) => {
              const prod = PRODUCT_BY_SLUG.get(item.slug)!;
              return (
                <div className="summary-row" key={item.slug}>
                  <span>{item.qty}× {productNamePl(prod.slug, prod.name)}</span>
                  <span>{eurPl(prod.priceCents * item.qty)}</span>
                </div>
              );
            })}
            <div className="summary-row"><span>Produkty razem</span><span>{eurPl(totals.productsCents)}</span></div>
            <div className="summary-row"><span>Bon zastosowany</span><span>−{eurPl(totals.voucherAppliedCents)}</span></div>
            {totals.unusedVoucherCents > 0 && (
              <p className="ok">Z bonu pozostaje jeszcze {eurPl(totals.unusedVoucherCents)} — można wykorzystać w kolejnym zamówieniu do terminu ważności.</p>
            )}
            {totals.differenceCents > 0 && (
              <div className="summary-row"><span>Dopłata za produkty ponad bon</span><span>{eurPl(totals.differenceCents)}</span></div>
            )}
            <h3>Dostawa (zawsze płatna, poza bonem)</h3>
            {(Object.keys(SHIPPING) as ShippingMethod[]).map((method) => (
              <label key={method} className={`shipping-option ${shippingMethod === method ? "selected" : ""}`}>
                <span>
                  <input type="radio" name="shipping-polonia" checked={shippingMethod === method}
                    onChange={() => { setShippingMethod(method); touch(); }}
                    style={{ width: "auto", marginRight: 8 }} />
                  {SHIPPING_PL[method].label} · {SHIPPING_PL[method].estimate}
                </span>
                <strong>{eurPl(SHIPPING[method].cents)}</strong>
              </label>
            ))}
            <p style={{ color: "var(--muted)", fontSize: 14 }}>
              Dostawa po świętach, zgodnie z wybraną opcją i strefą. Wysyłkę potwierdzamy
              e-mailem z prawdziwym śledzeniem przesyłki.
            </p>
            <div className="summary-row total"><span>Do zapłaty</span><span>{eurPl(totals.totalCents)}</span></div>
            <h3>Dane do dostawy</h3>
            {([
              ["name", "Imię i nazwisko", "text", "name"],
              ["email", "E-mail do potwierdzenia", "email", "email"],
              ["phone", "Telefon", "tel", "tel"],
              ["line1", "Adres", "text", "street-address"],
              ["line2", "Dodatkowe informacje (opcjonalnie)", "text", "address-line2"],
              ["postalCode", "Kod pocztowy", "text", "postal-code"],
              ["city", "Miejscowość", "text", "address-level2"],
            ] as const).map(([field, label, type, autoComplete]) => (
              <div key={field}>
                <label htmlFor={`polonia-${field}`}>{label}</label>
                <input id={`polonia-${field}`} type={type} autoComplete={autoComplete}
                  required={field !== "line2"} value={delivery[field]}
                  onChange={(e) => { setDelivery((prev) => ({ ...prev, [field]: e.target.value })); touch(); }} />
              </div>
            ))}
            <label htmlFor="polonia-country">Kraj</label>
            <select id="polonia-country" autoComplete="country" value={delivery.country}
              onChange={(e) => { setDelivery((prev) => ({ ...prev, country: e.target.value })); touch(); }}>
              <option value="PL">Polska</option>
              <option value="DE">Niemcy</option>
              <option value="CZ">Czechy</option>
              <option value="SK">Słowacja</option>
              <option value="AT">Austria</option>
              <option value="NL">Holandia</option>
              <option value="BE">Belgia</option>
              <option value="FR">Francja</option>
              <option value="ES">Hiszpania</option>
              <option value="PT">Portugalia</option>
              <option value="GB">Wielka Brytania</option>
              <option value="IE">Irlandia</option>
            </select>
            {message && <p className="warn">{message}</p>}
            {!clientSecret ? (
              <p style={{ marginTop: 18 }}>
                <button className="btn olive" disabled={busy} onClick={startCheckout}>
                  {busy ? "Przygotowywanie płatności…" : `Zapłać ${eurPl(totals.totalCents)}`}
                </button>
              </p>
            ) : (
              <Elements stripe={loadStripe(publishableKey)} options={{ clientSecret, locale: "pl" }}>
                <PaymentForm totalCents={totals.totalCents} />
              </Elements>
            )}
          </>
        )}
      </section>

      {totals && (
        <div className="savings-bar" role="status">
          <span>🎄 Bon: <strong>{eurPl(totals.voucherAppliedCents)}</strong> · ważny jeszcze {countdown.label}</span>
          <a className="btn olive btn-small" href="#checkout-polonia">Do zapłaty {eurPl(totals.totalCents)} →</a>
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
    setBusy(true); setError(null);
    const { error: submitError } = await elements.submit();
    if (submitError) {
      setError(submitError.message ?? "Proszę sprawdzić dane płatności.");
      setBusy(false); return;
    }
    const { error: confirmError, paymentIntent } = await stripe.confirmPayment({ elements, redirect: "if_required" });
    if (confirmError) setError(confirmError.message ?? "Płatność nie została ukończona.");
    else if (paymentIntent?.status === "succeeded") setDone(true);
    setBusy(false);
  }

  if (done) {
    return <p className="ok">Płatność potwierdzona. Dziękujemy — zamówienie trafia do realizacji, a wysyłkę potwierdzimy e-mailem.</p>;
  }
  return (
    <div style={{ marginTop: 18 }}>
      <PaymentElement />
      {error && <p className="warn">{error}</p>}
      <p style={{ marginTop: 16 }}>
        <button className="btn olive" disabled={busy || !stripe} onClick={pay}>
          {busy ? "Płatność w toku…" : `Potwierdź płatność ${eurPl(totalCents)}`}
        </button>
      </p>
      <p style={{ color: "var(--muted)", fontSize: 13 }}>
        Bezpieczna płatność obsługiwana przez Stripe. Dostawa jest zawsze płatna; suma nigdy nie wynosi 0 €.
      </p>
    </div>
  );
}
