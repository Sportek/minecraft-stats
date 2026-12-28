import { useSyncExternalStore } from "react";

const STORAGE_KEY = "dashboard-collapsed-groups";
const listeners = new Set<() => void>();

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
};

const read = () => localStorage.getItem(STORAGE_KEY) ?? "";
const readOnServer = () => "";

export const useCollapsedGroups = () => {
  const collapsed = useSyncExternalStore(subscribe, read, readOnServer).split(",").filter(Boolean);

  const toggle = (group: string) => {
    const next = collapsed.includes(group) ? collapsed.filter((key) => key !== group) : [...collapsed, group];
    localStorage.setItem(STORAGE_KEY, next.join(","));
    listeners.forEach((listener) => listener());
  };

  return { collapsed, toggle };
};
