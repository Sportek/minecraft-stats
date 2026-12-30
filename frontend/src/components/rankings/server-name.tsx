import { Link } from "@/i18n/navigation";
import { serverPath } from "@/lib/server-url";
import { cn } from "@/lib/utils";
import type { ServerRow } from "./server-row";

/** Server name whose link covers the whole row or podium step around it. */
export function ServerName({ row, className }: Readonly<{ row: ServerRow; className?: string }>) {
  return (
    <Link
      href={serverPath(row.id, row.name)}
      // Every page of results would otherwise render 25 server pages in advance.
      prefetch={false}
      className={cn(
        "truncate font-bold text-ink outline-none after:absolute after:inset-0 focus-visible:after:outline-[3px] focus-visible:after:-outline-offset-[3px] focus-visible:after:outline-(--block-focus)",
        className
      )}
    >
      {row.name}
    </Link>
  );
}
