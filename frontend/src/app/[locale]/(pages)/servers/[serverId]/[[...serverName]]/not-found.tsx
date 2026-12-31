"use client";

import { ServerPage } from "@/components/serveur/page/server-page";

/** Asked again in the browser: a moderator's token also reads the servers awaiting approval. */
export default function ServerNotFound() {
  return <ServerPage initialServer={undefined} initialRanks={undefined} />;
}
