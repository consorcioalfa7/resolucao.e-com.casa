import { OfferPage } from "@/components/OfferPage";

export const dynamic = "force-dynamic";

export default async function OfferLinkPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  return <OfferPage token={decodeURIComponent(token)} />;
}
