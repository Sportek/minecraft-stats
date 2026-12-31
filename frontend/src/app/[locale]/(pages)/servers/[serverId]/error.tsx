"use client";

import { ServerLoadError } from "@/components/serveur/page/page-states";

export default function ServerError({ error }: Readonly<{ error: Error }>) {
  return <ServerLoadError error={error} onRetry={() => window.location.reload()} />;
}
