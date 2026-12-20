import type { Metadata } from "next";
import { CampanhaClient } from "@/components/CampanhaClient";

// Página pública da campanha Fim de Ano (partilha em grupos): sem token.
// Metadata própria para a pré-visualização do link partilhado.
export const metadata: Metadata = {
  title: "Fim de Ano — 50% em tudo | E-com.casa",
  description:
    "Luz de Natal, casa acolhedora e painéis ripados a metade do preço. Pagamento por MB WAY, Multibanco ou cartão. Transporte visível no total, sem surpresas.",
  openGraph: {
    title: "Fim de Ano — 50% em tudo | E-com.casa",
    description:
      "Lâmpadas, candeeiros e painéis ripados a metade do preço, com pagamento por MB WAY.",
    type: "website",
  },
};

export const dynamic = "force-dynamic";

export default function CampanhaPage() {
  return (
    <CampanhaClient
      publishableKey={process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY ?? ""}
    />
  );
}
