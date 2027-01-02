import { BlockButton } from "@/components/ui/block-button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/use-toast";
import { featureLinkPage, getFeaturedLinkPages, unfeatureLinkPage } from "@/http/admin-link-pages";
import { Link } from "@/i18n/navigation";
import { useTranslations } from "next-intl";
import { useState, type FormEvent } from "react";
import useSWR from "swr";

// Accepts `name`, `@name` or the page's full address.
const handleFrom = (typed: string) => typed.trim().split(/[?#]/)[0].replace(/\/+$/, "").split(/[@/]/).pop() ?? "";

export function FeaturedLinkPages({ token }: Readonly<{ token: string }>) {
  const t = useTranslations("Admin.linkPages.featured");
  const { toast } = useToast();
  const [address, setAddress] = useState("");
  const featured = useSWR(["admin-featured-link-pages", token], () => getFeaturedLinkPages(token));

  const run = async (change: () => Promise<void>, done: string) => {
    try {
      await change();
      await featured.mutate();
      toast({ description: done });
    } catch (error) {
      toast({ variant: "error", description: error instanceof Error ? error.message : t("failed") });
    }
  };

  const feature = (event: FormEvent) => {
    event.preventDefault();
    void run(async () => {
      await featureLinkPage(handleFrom(address), token);
      setAddress("");
    }, t("added"));
  };

  return (
    <section className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4">
      <div>
        <h2 className="text-base font-bold">{t("title")}</h2>
        <p className="text-sm text-muted-foreground">{t("subtitle")}</p>
      </div>
      <form onSubmit={feature} className="flex flex-wrap gap-2">
        <Input
          required
          value={address}
          onChange={(event) => setAddress(event.target.value)}
          aria-label={t("handle")}
          placeholder="@name"
          className="min-w-0 flex-1"
        />
        <BlockButton size="sm" type="submit">{t("add")}</BlockButton>
      </form>
      {featured.error && <p className="text-sm text-muted-foreground">{t("failed")}</p>}
      <ul className="flex flex-col gap-2">
        {featured.data?.map((page) => (
          <li key={page.id} className="flex items-center justify-between gap-3 rounded-lg bg-secondary p-3 text-sm">
            <div className="min-w-0">
              <Link href={`/@${page.handle}`} target="_blank" className="font-semibold hover:underline">
                {page.displayName} · @{page.handle}
              </Link>
              {!page.indexable && <p className="text-destructive">{t("blocked")}</p>}
            </div>
            <BlockButton variant="stone" size="sm" onClick={() => run(() => unfeatureLinkPage(page.id, token), t("removed"))}>
              {t("remove")}
            </BlockButton>
          </li>
        ))}
      </ul>
    </section>
  );
}
