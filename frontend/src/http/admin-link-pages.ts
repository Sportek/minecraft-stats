import type { ReportedLinkPage } from "@/types/link-page";
import { apiFetch } from "./client";

export const getReportedLinkPages = (token: string) =>
  apiFetch<ReportedLinkPage[]>("/admin/link-pages", { token, cache: "no-store" });

export const moderateLinkPage = (id: number, action: "suspend" | "restore" | "dismiss", token: string) =>
  apiFetch<void>(`/admin/link-pages/${id}/${action}`, { method: "POST", token });
