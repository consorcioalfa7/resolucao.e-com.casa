export default function Home() {
  return (
    <section className="card">
      <p className="eyebrow">Resolução de encomendas</p>
      <h1>A sua encomenda merece uma resolução.</h1>
      <p>
        Se recebeu o nosso email de boas festas, abra o link único que lá vem —
        é ele que identifica o seu caso, o valor pago e as suas opções:
        reembolso integral ou vale de compra em dobro.
      </p>
      <p>
        Não tem link, ou a sua compra não foi localizada automaticamente?{" "}
        <a href="/formulario">
          <strong>Preencha o formulário de validação</strong>
        </a>{" "}
        e tratamos do seu caso manualmente.
      </p>
    </section>
  );
}
