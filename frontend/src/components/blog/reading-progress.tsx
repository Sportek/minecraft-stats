"use client";

import { useEffect, useState } from "react";

/** Experience bar filling as the article scrolls past. */
export function ReadingProgress({ targetId, label }: Readonly<{ targetId: string; label: string }>) {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const update = () => {
      const box = document.getElementById(targetId)?.getBoundingClientRect();
      if (!box) return;
      const read = (window.innerHeight * 0.6 - box.top) / box.height;
      setProgress(Math.round(Math.min(1, Math.max(0, read)) * 100));
    };
    window.addEventListener("scroll", update, { passive: true });
    update();
    return () => window.removeEventListener("scroll", update);
  }, [targetId]);

  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={progress}
      className="relative h-3 overflow-hidden rounded-[3px] border-2 border-navy bg-panel"
    >
      <div className="h-full origin-left bg-(--block-green)" style={{ transform: `scaleX(${progress / 100})` }} />
      <div className="absolute inset-0 bg-[repeating-linear-gradient(90deg,transparent_0_calc(5%-2px),var(--navy)_calc(5%-2px)_5%)] opacity-40" />
    </div>
  );
}
