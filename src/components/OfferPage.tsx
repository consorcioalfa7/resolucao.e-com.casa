import { OfferClient } from "@/components/OfferClient";
import { OfferExpiredError, verifyOfferToken } from "@/lib/offer-token";

// Página da campanha "Paga 1, leva 2 — 24H" em /o/<token>.
// Token inválido ou expirado: página honesta de oferta terminada.
export function OfferPage({ token }: { token?: string }) {
  if (!token) return <OfferEnded />;
  let offer;
  try {
    offer = verifyOfferToken(token);
  } catch (err) {
    return <OfferEnded expired={err instanceof OfferExpiredError} />;
  }
  return (
    <OfferClient
      token={token}
      caseRef={offer.caseRef}
      orderNumber={offer.orderNumber}
      customerName={offer.name ?? ""}
      customerEmail={offer.email ?? ""}
      expiresAt={offer.exp}
      publishableKey={process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY ?? ""}
    />
  );
}

function OfferEnded({ expired = false }: { expired?: boolean }) {
  return (
    <section className="card">
      <p className="eyebrow">🎄 E-com.casa · Boas festas</p>
      <h1>{expired ? "Esta oferta de 24H já terminou" : "Não conseguimos validar este link"}</h1>
      <p>
        Obrigado pelo interesse. Se ainda quiser concluir a sua compra ou
        tiver alguma dúvida, escreva-nos para{" "}
        <a href="mailto:support@e-com.casa">support@e-com.casa</a> — a nossa
        equipa ajuda com todo o gosto.
      </p>
    </section>
  );
}
