import { ResolutionClient } from "@/components/ResolutionClient";
import { verifyToken } from "@/lib/token";

export const dynamic = "force-dynamic";

export default async function ResolucaoPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const { token } = await searchParams;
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
  return (
    <ResolutionClient
      token={token}
      caseRef={caseToken.caseRef}
      orderNumber={caseToken.orderNumber}
      paidAmountCents={caseToken.paidAmountCents}
      publishableKey={process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY ?? ""}
    />
  );
}
