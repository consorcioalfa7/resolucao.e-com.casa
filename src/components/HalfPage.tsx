import { HalfClient } from "@/components/HalfClient";
import { HalfExpiredError, verifyHalfToken } from "@/lib/half-token";

// Página da campanha "50% em tudo por 48H" (reembolsados) em /m/<token>.
// Token inválido ou expirado: página honesta de oferta terminada,
// lembrando que o reembolso fica feito na mesma.
export function HalfPage({ token }: { token?: string }) {
  if (!token) return <HalfEnded />;
  let half;
  try {
    half = verifyHalfToken(token);
  } catch (err) {
    return <HalfEnded expired={err instanceof HalfExpiredError} />;
  }
  return (
    <HalfClient
      token={token}
      caseRef={half.caseRef}
      orderNumber={half.orderNumber}
      refundedAmountCents={half.refundedAmountCents}
      customerName={half.name ?? ""}
      customerEmail={half.email ?? ""}
      expiresAt={half.exp}
      publishableKey={process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY ?? ""}
    />
  );
}

function HalfEnded({ expired = false }: { expired?: boolean }) {
  return (
    <section className="card">
      <p className="eyebrow">🎄 E-com.casa · Boas festas</p>
      <h1>{expired ? "Esta oferta de 48H já terminou" : "Não conseguimos validar este link"}</h1>
      <p>
        O seu reembolso fica na mesma feito — esta oferta era apenas um
        convite, sem qualquer obrigação. Se tiver alguma dúvida sobre o
        reembolso ou quiser concluir uma compra, escreva-nos para{" "}
        <a href="mailto:support@e-com.casa">support@e-com.casa</a> — a nossa
        equipa ajuda com todo o gosto.
      </p>
    </section>
  );
}
