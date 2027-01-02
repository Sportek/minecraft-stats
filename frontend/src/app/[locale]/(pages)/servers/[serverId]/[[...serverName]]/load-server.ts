import { HttpError } from "@/app/_cheatcode";
import { getServer } from "@/http/server";
import type { ServerData } from "@/types/server";
import { cache } from "react";

type LoadedServer = { status: "found"; data: ServerData } | { status: "missing" | "hidden" };

// Server ids are 32-bit in the database: beyond that the API fails instead of answering 404.
const MAX_ID = 2_147_483_647;

/** Throws on a passing failure, so the page cached before it stays online. */
export const loadServer = cache(async (serverId: string): Promise<LoadedServer> => {
  const id = Number(serverId);
  if (!Number.isInteger(id) || id <= 0 || id > MAX_ID) return { status: "missing" };
  try {
    return { status: "found", data: await getServer(id) };
  } catch (error) {
    if (error instanceof HttpError && error.status === 404) return { status: "missing" };
    if (error instanceof HttpError && error.status === 410) return { status: "hidden" };
    throw error;
  }
});
