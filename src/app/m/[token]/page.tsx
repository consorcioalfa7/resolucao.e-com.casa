import { HalfPage } from "@/components/HalfPage";

export const dynamic = "force-dynamic";

export default async function HalfLinkPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  return <HalfPage token={decodeURIComponent(token)} />;
}
