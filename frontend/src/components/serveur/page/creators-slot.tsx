"use client";

import { createContext, useContext, type ReactNode } from "react";

const CreatorsContext = createContext<ReactNode>(null);

/** Carries the server rendered creators from the layout into the client page. */
export function CreatorsProvider({ creators, children }: Readonly<{ creators: ReactNode; children: ReactNode }>) {
  return <CreatorsContext.Provider value={creators}>{children}</CreatorsContext.Provider>;
}

export const useCreators = () => useContext(CreatorsContext);
