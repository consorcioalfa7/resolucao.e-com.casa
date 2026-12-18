import { ResolutionClient } from "@/components/ResolutionClient";
import { verifyToken } from "@/lib/token";
import { fetchPrefill } from "@/lib/prefill";

// Página do cliente partilhada por /r/<token> (link curto do email)
// e /resolucao?token=... (compatibilidade).
export async function ResolutionPage({ token }: { token?: string }) {
  if (!token) {
    return (
      <section className="card">
        <h1>Link em falta</h1>
        <p>
          Abra o link único do email que lhe enviámos, ou{" "}
          <a href="/formulario">preencha o formulário de validação</a>.
        </p>
      </section>
    );
  }
  let caseToken;
  try {
    caseToken = verifyToken(token);
  } catch (err) {
    return (
      <section className="card">
        <h1>Não conseguimos validar este link</h1>
        <p>{err instanceof Error ? err.message : "Link inválido"}</p>
        <p>
          Escreva-nos para{" "}
          <a href="mailto:support@e-com.casa">support@e-com.casa</a> ou{" "}
          <a href="/formulario">preencha o formulário de validação</a>. A
          expiração do vale não apaga o seu direito ao reembolso.
        </p>
      </section>
    );
  }
  const prefill = await fetchPrefill(caseToken);
  return (
    <ResolutionClient
      token={token}
      caseRef={caseToken.caseRef}
      orderNumber={caseToken.orderNumber}
      paidAmountCents={caseToken.paidAmountCents}
      customerName={prefill.name || caseToken.name || ""}
      prefill={prefill}
      publishableKey={process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY ?? ""}
    />
  );
}
