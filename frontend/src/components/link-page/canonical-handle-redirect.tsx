"use client";

import { useRouter } from "@/i18n/navigation";
import { useEffect } from "react";

// An HTTP redirect from the cached page would drop `?src=`, which links under old videos rely on.
export function CanonicalHandleRedirect({ handle }: Readonly<{ handle: string }>) {
  const router = useRouter();

  useEffect(() => {
    router.replace(`/@${handle}${window.location.search}`);
  }, [handle, router]);

  return null;
}
