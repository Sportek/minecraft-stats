import { useAuth } from "@/contexts/auth";
import { getMyServers, getServerAsModerator } from "@/http/server";
import useSWR from "swr";

/** The server as its manager sees it, hidden or not: the public read refuses hidden ones. */
export function useManagedServer(serverId: number) {
  const { user, getToken } = useAuth();
  const token = getToken();
  const isAdmin = user?.role === "admin";
  // Same key as "My servers", so a change made here also refreshes that list.
  const mine = useSWR(token ? ["my-servers", token] : null, () => getMyServers(token ?? ""));
  const moderated = useSWR(token && isAdmin ? ["managed-server", serverId, token] : null, () =>
    getServerAsModerator(serverId, token ?? "")
  );
  const owned = mine.data?.find((item) => item.server.id === serverId);

  return {
    data: isAdmin ? moderated.data : owned,
    isAdmin,
    isOwner: owned !== undefined,
    isLoading: mine.isLoading || moderated.isLoading,
    refresh: () => Promise.all([mine.mutate(), moderated.mutate()]),
  };
}
