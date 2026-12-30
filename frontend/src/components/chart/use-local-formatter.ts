import { DateTimeFormatOptions, useFormatter } from "next-intl";

/**
 * next-intl formats in the server's time zone, but the axis and the calendar are
 * computed in the reader's. Only for components that never render on the server.
 */
export function useLocalFormatter() {
  const format = useFormatter();
  const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  return {
    date: (time: number, options: DateTimeFormatOptions) => format.dateTime(new Date(time), { timeZone, ...options }),
    number: format.number,
  };
}
