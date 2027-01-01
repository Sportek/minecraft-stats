import { Skeleton } from "@/components/ui/skeleton";
import { RANKING_LIMIT } from "@/http/rankings";

const RankingLoading = () => (
  <div className="space-y-6 sm:space-y-3.5" aria-busy="true">
    <Skeleton className="h-9 w-3/4" />
    <Skeleton className="h-5 w-full max-w-2xl" />
    <Skeleton className="h-12 w-full max-w-xl" />
    <Skeleton className="h-12 w-full" />
    <Skeleton className="h-22 w-full" />
    <div className="space-y-px">
      {Array.from({ length: RANKING_LIMIT }, (_, i) => (
        <Skeleton key={i} className="h-19 rounded-none sm:h-17" />
      ))}
    </div>
  </div>
);

export default RankingLoading;
