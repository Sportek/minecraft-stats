import type { ReactNode } from "react";

/** One setting: its title on the left, its fields on the right. */
export function SettingsRow({ title, children }: Readonly<{ title: string; children: ReactNode }>) {
  return (
    <section className="grid gap-3 p-4 sm:p-5 md:grid-cols-[11rem_1fr] md:gap-6">
      <h2 className="text-base font-bold">{title}</h2>
      <div className="min-w-0 space-y-3">{children}</div>
    </section>
  );
}

export const settingsCardClass = "divide-y divide-line rounded-lg border border-line bg-tile";
