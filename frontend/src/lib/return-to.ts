const KEY = "returnTo";

/** Kept in the tab's storage: the OAuth round trip loses the router state. */
export const rememberReturnPath = (path: string) => sessionStorage.setItem(KEY, path);

export function takeReturnPath(): string {
  const path = sessionStorage.getItem(KEY);
  sessionStorage.removeItem(KEY);
  return path ?? "/";
}
