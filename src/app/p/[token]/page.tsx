import { PoloniaPage } from "@/components/PoloniaPage";
export const dynamic = "force-dynamic";
export default async function PoloniaLinkPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  return <PoloniaPage token={decodeURIComponent(token)} />;
}
