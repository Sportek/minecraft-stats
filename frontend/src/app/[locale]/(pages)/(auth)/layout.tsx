import { ReactNode } from "react";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex w-full flex-1 items-center justify-center pt-8 pb-10 sm:py-12">
      <main className="w-full max-w-[420px]">{children}</main>
    </div>
  );
}
