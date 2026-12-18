import { ResolutionPage } from "@/components/ResolutionPage";

export const dynamic = "force-dynamic";

export default async function ShortLinkPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  return <ResolutionPage token={decodeURIComponent(token)} />;
}
