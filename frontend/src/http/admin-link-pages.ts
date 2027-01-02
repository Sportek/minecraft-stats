import type { FeaturedLinkPage, ReportedLinkPage } from "@/types/link-page";
import { apiFetch } from "./client";

export const getReportedLinkPages = (token: string) =>
  apiFetch<ReportedLinkPage[]>("/admin/link-pages", { token, cache: "no-store" });

export const moderateLinkPage = (id: number, action: "suspend" | "restore" | "dismiss", token: string) =>
  apiFetch<void>(`/admin/link-pages/${id}/${action}`, { method: "POST", token });

export const getFeaturedLinkPages = (token: string) =>
  apiFetch<FeaturedLinkPage[]>("/admin/featured-link-pages", { token, cache: "no-store" });

export const featureLinkPage = (handle: string, token: string) =>
  apiFetch<void>("/admin/featured-link-pages", { method: "POST", token, body: { handle } });

export const unfeatureLinkPage = (id: number, token: string) =>
  apiFetch<void>(`/admin/featured-link-pages/${id}`, { method: "DELETE", token });
