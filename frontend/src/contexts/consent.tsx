"use client";

import { createContext, useContext, useSyncExternalStore } from "react";

// "pending" until the saved choice is read, so the banner is never in the server HTML.
type ConsentState = "pending" | "unknown" | "granted" | "denied";

const STORAGE_KEY = "mcstats_analytics_consent";

interface ConsentContextProps {
  consent: ConsentState;
  grant: () => void;
  deny: () => void;
}

const ConsentContext = createContext<ConsentContextProps | null>(null);

export const useConsent = () => {
  const context = useContext(ConsentContext);
  if (!context) {
    throw new Error("useConsent must be used within a ConsentProvider");
  }
  return context;
};

const listeners = new Set<() => void>();

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
};

const readConsent = (): ConsentState => {
  const stored = localStorage.getItem(STORAGE_KEY);
  return stored === "granted" || stored === "denied" ? stored : "unknown";
};

const readServerConsent = (): ConsentState => "pending";

const save = (choice: "granted" | "denied") => {
  localStorage.setItem(STORAGE_KEY, choice);
  listeners.forEach((listener) => listener());
};

const grant = () => save("granted");
const deny = () => save("denied");

export const ConsentProvider = ({ children }: { children: React.ReactNode }) => {
  const consent = useSyncExternalStore(subscribe, readConsent, readServerConsent);

  return <ConsentContext.Provider value={{ consent, grant, deny }}>{children}</ConsentContext.Provider>;
};
