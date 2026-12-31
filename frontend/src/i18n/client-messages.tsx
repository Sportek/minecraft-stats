import { NextIntlClientProvider } from "next-intl";
import { getMessages } from "next-intl/server";
import type { ReactNode } from "react";

/** Read by server components only: never sent to the browser. */
const SERVER_ONLY = ["Community", "Discord", "Og", "StaticPages"];

/** Needed once signed in, and half of the catalog: public pages do without them. */
const SIGNED_IN_ONLY = ["Account", "AddServer", "Admin", "LinkStats", "ServerClicks"];

async function MessagesProvider({ without, children }: Readonly<{ without: string[]; children: ReactNode }>) {
  const messages = await getMessages();
  const sent = Object.fromEntries(Object.entries(messages).filter(([namespace]) => !without.includes(namespace)));
  return <NextIntlClientProvider messages={sent}>{children}</NextIntlClientProvider>;
}

export const PublicMessages = ({ children }: Readonly<{ children: ReactNode }>) => (
  <MessagesProvider without={[...SERVER_ONLY, ...SIGNED_IN_ONLY]}>{children}</MessagesProvider>
);

export const SignedInMessages = ({ children }: Readonly<{ children: ReactNode }>) => (
  <MessagesProvider without={SERVER_ONLY}>{children}</MessagesProvider>
);
