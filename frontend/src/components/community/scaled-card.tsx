"use client";

import { type ReactNode, useEffect, useRef, useState } from "react";
import { CARD_WIDTH } from "@/components/discord/card-frame";

/** Shrinks a fixed-width bot card to the width of its container. */
export const ScaledCard = ({ children }: { children: ReactNode }) => {
  const ref = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState<number>();

  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => setScale(entry.contentRect.width / CARD_WIDTH));
    observer.observe(ref.current!);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={ref} className="w-full overflow-hidden">
      <div aria-hidden="true" className={scale ? undefined : "invisible h-64"} style={{ zoom: scale }}>
        {children}
      </div>
    </div>
  );
};
