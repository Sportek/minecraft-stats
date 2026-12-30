import { ReactNode } from "react";

const RankingsLayout = ({ children }: { children: ReactNode }) => (
  // The canvas of the older pages is tinted: the shadow paints the page colour edge to edge.
  <main className="w-full flex-1 space-y-3.5 bg-page py-4 shadow-[0_0_0_100vmax_var(--page)] [clip-path:inset(0_-100vmax)] sm:py-6">
    {children}
  </main>
);

export default RankingsLayout;
