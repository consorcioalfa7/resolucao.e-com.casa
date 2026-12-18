import { ResolutionPage } from "@/components/ResolutionPage";

export const dynamic = "force-dynamic";

export default async function ResolucaoPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const { token } = await searchParams;
  return <ResolutionPage token={token} />;
}
