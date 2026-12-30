import { useSyncExternalStore } from "react";

const MINUTE = 60_000;

const subscribe = (onChange: () => void) => {
  const timer = setInterval(onChange, MINUTE);
  return () => clearInterval(timer);
};
const read = () => Math.floor(Date.now() / MINUTE) * MINUTE;
const readOnServer = () => null;

/** The current minute, `null` while server rendering so hydration matches. */
export function useNow() {
  return useSyncExternalStore(subscribe, read, readOnServer);
}
