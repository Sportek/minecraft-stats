import type { LinkApproval, ReportedLinkPage } from "@/types/link-page";
import { apiFetch } from "./client";

export const getReportedLinkPages = (token: string) =>
  apiFetch<ReportedLinkPage[]>("/admin/link-pages", { token, cache: "no-store" });

export const moderateLinkPage = (id: number, action: "suspend" | "restore" | "dismiss", token: string) =>
  apiFetch<void>(`/admin/link-pages/${id}/${action}`, { method: "POST", token });

export const getLinkApprovals = (token: string) =>
  apiFetch<LinkApproval[]>("/admin/link-approvals", { token, cache: "no-store" });

export const approveLinkUrl = (url: string, token: string) =>
  apiFetch<void>("/admin/link-approvals", { method: "POST", token, body: { url } });

export const revokeLinkApproval = (id: number, token: string) =>
  apiFetch<void>(`/admin/link-approvals/${id}`, { method: "DELETE", token });
