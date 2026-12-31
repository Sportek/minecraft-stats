import { DateTimeFormatOptions, useFormatter } from "next-intl";
import { useSyncExternalStore } from "react";

const subscribeToNothing = () => () => {};
const getTimeZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone;
const getServerTimeZone = () => undefined;

/**
 * next-intl formats in the server's time zone, but the axis and the calendar are
 * computed in the reader's. The server's zone is kept until hydration is over.
 */
export function useLocalFormatter() {
  const format = useFormatter();
  const timeZone = useSyncExternalStore(subscribeToNothing, getTimeZone, getServerTimeZone);
  return {
    date: (time: number, options: DateTimeFormatOptions) => format.dateTime(new Date(time), { ...(timeZone && { timeZone }), ...options }),
    number: format.number,
  };
}
