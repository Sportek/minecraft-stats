import { ServerPage } from "@/components/serveur/page/server-page";
import { getServerRanks } from "@/http/server";
import { setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { loadServer } from "./load-server";

type Props = Readonly<{ params: Promise<{ locale: string; serverId: string }> }>;

export default async function Page({ params }: Props) {
  const { locale, serverId } = await params;
  setRequestLocale(locale);
  const [result, ranks] = await Promise.all([
    loadServer(serverId),
    getServerRanks(Number(serverId), { next: { revalidate: 600 } }).catch(() => undefined),
  ]);
  if (result.status === "missing") notFound();

  return <ServerPage initialServer={result.status === "found" ? result.data : undefined} initialRanks={ranks} />;
}
