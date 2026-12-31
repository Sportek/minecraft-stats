import { ServerUnavailable } from "@/components/serveur/page/page-states";

export default function ServerNotFound() {
  return <ServerUnavailable reason="notFound" />;
}
