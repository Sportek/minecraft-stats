export interface NavLink {
  href: string;
  key: "servers" | "creators" | "community" | "blog";
  icon: string;
  prefixes?: string[];
}

export const navLinks = (linkPages: boolean): NavLink[] => [
  { href: "/rankings/players", key: "servers", icon: "tracked-servers", prefixes: ["/rankings", "/servers"] },
  ...(linkPages ? [{ href: "/creators", key: "creators", icon: "online-players", prefixes: ["/creators"] } as NavLink] : []),
  { href: "/community", key: "community", icon: "community", prefixes: ["/community"] },
  { href: "/blog", key: "blog", icon: "blog", prefixes: ["/blog"] },
];
