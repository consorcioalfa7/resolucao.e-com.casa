import { FormularioClient } from "@/components/FormularioClient";

export default function FormularioPage() {
  return (
    <section className="card">
      <p className="eyebrow">Validação manual</p>
      <h1>Não localizámos a sua compra automaticamente</h1>
      <p>
        Conte-nos os dados da compra inicial. Validamos contra os nossos
        registos e respondemos por email com o link da sua resolução:
        reembolso integral ou vale em dobro até 24 de dezembro.
      </p>
      <FormularioClient />
    </section>
  );
}
