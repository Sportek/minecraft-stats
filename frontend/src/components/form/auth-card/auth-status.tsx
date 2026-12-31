import { Spinner } from "@/components/ui/spinner";
import { cn } from "@/lib/utils";
import { CircleAlert, CircleCheck } from "lucide-react";

const TONES = {
  loading: "bg-panel text-ink-muted",
  success: "bg-green-700/10 text-green-700 dark:text-green-400",
  error: "bg-red-600/10 text-red-700 dark:text-red-400",
};

/** Outcome of an emailed link or a submitted form: a tile, a few words and where to go next. */
export function AuthStatus({
  tone,
  title,
  description,
  children,
}: Readonly<{ tone: keyof typeof TONES; title?: string; description: string; children?: React.ReactNode }>) {
  const Icon = tone === "error" ? CircleAlert : CircleCheck;

  return (
    <div role="status" className="flex flex-col items-center gap-4 text-center">
      <span className={cn("flex size-14 items-center justify-center rounded-lg", TONES[tone])}>
        {tone === "loading" ? <Spinner size="lg" /> : <Icon className="size-7" aria-hidden="true" />}
      </span>
      <div className="flex flex-col gap-1">
        {title && <p className="font-bold">{title}</p>}
        <p className="text-sm text-ink-muted">{description}</p>
      </div>
      {children}
    </div>
  );
}
