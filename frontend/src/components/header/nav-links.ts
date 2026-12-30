export interface NavLink {
  href: string;
  key: "servers" | "rankings" | "creators" | "community" | "blog";
  icon: string;
  prefix?: string;
}

export const navLinks = (linkPages: boolean): NavLink[] => [
  { href: "/", key: "servers", icon: "tracked-servers", prefix: "/servers" },
  { href: "/rankings/players", key: "rankings", icon: "records", prefix: "/rankings" },
  ...(linkPages ? [{ href: "/creators", key: "creators", icon: "online-players", prefix: "/creators" } as const] : []),
  { href: "/community", key: "community", icon: "community", prefix: "/community" },
  { href: "/blog", key: "blog", icon: "blog", prefix: "/blog" },
];
