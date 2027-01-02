import { SignedInGate } from "@/components/account/signed-in-gate";
import { SignedInMessages } from "@/i18n/client-messages";
import { setRequestLocale } from "next-intl/server";
import type { ReactNode } from "react";

type Props = Readonly<{ children: ReactNode; params: Promise<{ locale: string }> }>;

export default async function AccountLayout({ children, params }: Props) {
  setRequestLocale((await params).locale);
  return (
    <SignedInMessages>
      <SignedInGate>{children}</SignedInGate>
    </SignedInMessages>
  );
}
