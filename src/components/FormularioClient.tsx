"use client";

import { useState } from "react";

export function FormularioClient() {
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setMessage(null);
    const form = new FormData(e.currentTarget);
    try {
      const res = await fetch("/api/formulario", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(Object.fromEntries(form.entries())),
      });
      const data = await res.json();
      setMessage(data.message ?? data.error ?? "Pedido registado.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit}>
      <label htmlFor="nome">Nome</label>
      <input id="nome" name="nome" required />
      <label htmlFor="email">Email da compra</label>
      <input id="email" name="email" type="email" required />
      <label htmlFor="orderNumber">Número de encomenda (EC-…, se tiver)</label>
      <input id="orderNumber" name="orderNumber" placeholder="EC-000000" />
      <label htmlFor="tracking">Código de rastreio (opcional)</label>
      <input id="tracking" name="tracking" placeholder="ECC-…" />
      <label htmlFor="paidAmount">Valor pago</label>
      <input id="paidAmount" name="paidAmount" placeholder="€ 50,00" />
      <label htmlFor="paymentMethod">Método de pagamento</label>
      <select id="paymentMethod" name="paymentMethod">
        <option>Cartão</option>
        <option>MB Way</option>
        <option>PayPal</option>
        <option>Outro</option>
      </select>
      <label htmlFor="choice">O que prefere?</label>
      <select id="choice" name="choice">
        <option value="vale">Vale de compra em dobro (até 24 dez)</option>
        <option value="reembolso">Reembolso integral</option>
      </select>
      <label htmlFor="proofNote">
        Comprovativo de pagamento (nota — envie o ficheiro por email para
        support@e-com.casa, indicando o seu email)
      </label>
      <textarea id="proofNote" name="proofNote" rows={3} />
      {message && <p className="ok">{message}</p>}
      <p style={{ marginTop: 18 }}>
        <button className="btn olive" disabled={busy} type="submit">
          {busy ? "A enviar…" : "Enviar pedido"}
        </button>
      </p>
    </form>
  );
}
