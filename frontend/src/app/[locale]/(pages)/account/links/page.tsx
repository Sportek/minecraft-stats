"use client";

import DashboardLayout from "@/components/account/dashboard-layout";
import { CreatePageForm } from "@/components/link-editor/create-page-form";
import { Editor } from "@/components/link-editor/editor";
import Loader from "@/components/loader";
import { useAuth } from "@/contexts/auth";
import { getLinkPlatforms, getMyLinkPage } from "@/http/link-editor";
import type { LinkPlatformType, OwnedLinkPage } from "@/types/link-page";
import { useTranslations } from "next-intl";
import useSWR from "swr";

// A link keeps its type after an admin disables it: the list only returns enabled ones.
const withUsedPlatforms = (platforms: LinkPlatformType[], page: OwnedLinkPage) => {
  const known = new Set(platforms.map((platform) => platform.id));
  const disabled = page.blocks
    .flatMap((block) => block.items)
    .flatMap((item) => (item.platform && !known.has(item.platform.id) ? [item.platform] : []));
  const unique = new Map(disabled.map((platform) => [platform.id, platform]));
  return [
    ...platforms,
    ...[...unique.values()].map(
      (platform): LinkPlatformType => ({
        ...platform,
        group: "other",
        domains: [],
        urlExample: null,
        position: 0,
        enabled: false,
      }),
    ),
  ];
};

const LinksPage = () => {
  const t = useTranslations("LinkEditor");
  const { user, getToken } = useAuth();
  const platforms = useSWR("link-platforms", getLinkPlatforms);
  const page = useSWR(user ? ["my-link-page", user.id] : null, () => getMyLinkPage(getToken() ?? ""), {
    revalidateOnFocus: false,
  });

  const content = () => {
    if (platforms.error || page.error) {
      return <p className="text-sm text-muted-foreground">{t("unavailable")}</p>;
    }
    if (!platforms.data || page.data === undefined) return <Loader message={t("loading")} />;
    const onChange = (next: OwnedLinkPage | null) => page.mutate(next, { revalidate: false });
    if (page.data === null) return <CreatePageForm onCreated={onChange} />;
    return (
      <Editor
        key={page.data.id}
        page={page.data}
        platforms={withUsedPlatforms(platforms.data, page.data)}
        onChange={onChange}
      />
    );
  };

  return <DashboardLayout>{content()}</DashboardLayout>;
};

export default LinksPage;
