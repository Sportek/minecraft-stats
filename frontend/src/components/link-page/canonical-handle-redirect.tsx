"use client";

import { useRouter } from "@/i18n/navigation";
import { useEffect } from "react";

// Client-side redirect: the cached page can't see `?src=`, and a renamed page must keep it.
export function CanonicalHandleRedirect({ handle }: Readonly<{ handle: string }>) {
  const router = useRouter();

  useEffect(() => {
    router.replace(`/@${handle}${window.location.search}`);
  }, [handle, router]);

  return null;
}
