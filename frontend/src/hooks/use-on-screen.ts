import { useEffect, useState } from "react";

/** Whether the element given the returned ref is in the viewport. */
export function useOnScreen() {
  const [node, setNode] = useState<HTMLElement | null>(null);
  const [isOnScreen, setOnScreen] = useState(false);

  useEffect(() => {
    if (!node) return;
    const observer = new IntersectionObserver((entries) => setOnScreen(entries[entries.length - 1].isIntersecting));
    observer.observe(node);
    return () => {
      observer.disconnect();
      setOnScreen(false);
    };
  }, [node]);

  return [setNode, isOnScreen] as const;
}
