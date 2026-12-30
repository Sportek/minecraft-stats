import { ReactNode } from "react";

const RankingsLayout = ({ children }: { children: ReactNode }) => (
  <main className="w-full space-y-3.5 py-4 sm:py-6">{children}</main>
);

export default RankingsLayout;
