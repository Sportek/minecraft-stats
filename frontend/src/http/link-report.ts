import { apiFetch } from "./client";

export type LinkReportReason = "phishing" | "impersonation" | "inappropriate_content" | "other";

export const reportLinkPage = (
  handle: string,
  body: { reason: LinkReportReason; details?: string; turnstileToken?: string },
) => apiFetch<void>(`/link-pages/${handle}/report`, { method: "POST", body });
