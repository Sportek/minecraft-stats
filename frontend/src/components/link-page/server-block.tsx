import { ServerCard } from "@/components/link-page/server-card";
import { getDayOfPlayerCounts } from "@/http/link-page";
import type { LinkBlock, LinkServer } from "@/types/link-page";

export async function ServerBlock({ block, server }: Readonly<{ block: LinkBlock; server: LinkServer }>) {
  const history = await getDayOfPlayerCounts(server.id);
  return <ServerCard block={block} server={server} history={history} />;
}
