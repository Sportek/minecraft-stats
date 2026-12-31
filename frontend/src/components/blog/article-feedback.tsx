"use client";

import { BlockButton } from "@/components/ui/block-button";
import { useAuth } from "@/contexts/auth";
import { submitPostFeedback } from "@/http/post";
import { getVisitorId } from "@/lib/visitor-id";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";

type Vote = "yes" | "no";

/**
 * "Was this article helpful?" widget. The reader votes once; the choice is
 * remembered locally so returning readers see a thank-you instead of the prompt.
 * Aggregate results are admin-only (surfaced on the post stats page).
 */
export default function ArticleFeedback({ slug }: { slug: string }) {
  const t = useTranslations("Blog");
  const { getToken } = useAuth();
  const [vote, setVote] = useState<Vote | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(false);
  const [copied, setCopied] = useState(false);

  const storageKey = `mcstats_post_feedback_${slug}`;

  // Restore a prior vote so returning readers see their choice, not the prompt.
  useEffect(() => {
    try {
      const stored = localStorage.getItem(storageKey);
      if (stored === "yes" || stored === "no") setVote(stored);
    } catch {
      // localStorage unavailable: just show the prompt.
    }
  }, [storageKey]);

  const handleVote = async (choice: Vote) => {
    if (submitting || vote) return;

    const visitorId = getVisitorId();
    if (!visitorId) return;

    setSubmitting(true);
    setError(false);
    try {
      await submitPostFeedback(slug, choice === "yes", visitorId, getToken());
      setVote(choice);
      try {
        localStorage.setItem(storageKey, choice);
      } catch {
        // Non-fatal: the vote is recorded server-side regardless.
      }
    } catch {
      setError(true);
    } finally {
      setSubmitting(false);
    }
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
    } catch {
      return;
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="mt-12 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-5">
      {vote ? (
        <p role="status" className="font-bold">
          {t("feedback.thanks")}
        </p>
      ) : (
        <div className="flex flex-wrap items-center gap-3">
          <p className="font-bold">{t("feedback.prompt")}</p>
          <BlockButton size="sm" variant="stone" disabled={submitting} onClick={() => handleVote("yes")}>
            {t("feedback.yes")}
          </BlockButton>
          <BlockButton size="sm" variant="stone" disabled={submitting} onClick={() => handleVote("no")}>
            {t("feedback.no")}
          </BlockButton>
        </div>
      )}
      <BlockButton size="sm" variant="stone" onClick={copy}>
        <span aria-live="polite">{copied ? t("copied") : t("copyLink")}</span>
      </BlockButton>
      {error && (
        <p role="alert" className="w-full text-sm text-red-700 dark:text-red-400">
          {t("feedback.error")}
        </p>
      )}
    </div>
  );
}
