import { useToast } from "@/components/ui/use-toast";
import { MAX_FAVORITES, useFavorite } from "@/contexts/favorite";
import { useTranslations } from "next-intl";
import type { MouseEvent } from "react";

export function useFavoriteToggle(serverId: number) {
  const t = useTranslations("Servers.card.favorite");
  const { isFavorite, toggleFavorite } = useFavorite();
  const { toast } = useToast();

  const toggle = (event: MouseEvent) => {
    event.stopPropagation();
    event.preventDefault();
    if (!toggleFavorite(serverId)) {
      toast({ title: t("limitTitle"), description: t("limitDescription", { max: MAX_FAVORITES }), variant: "error" });
    }
  };

  return { active: isFavorite(serverId), toggle };
}
