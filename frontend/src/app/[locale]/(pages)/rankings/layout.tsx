import { ReactNode } from "react";

const RankingsLayout = ({ children }: { children: ReactNode }) => (
  // The canvas of the older pages is tinted: the shadow paints the page colour edge to edge.
  <main className="w-full flex-1 space-y-6 bg-page pt-4 pb-10 shadow-[0_0_0_100vmax_var(--page)] [clip-path:inset(0_-100vmax)] sm:space-y-3.5 sm:py-6">
    {children}
  </main>
);

export default RankingsLayout;
