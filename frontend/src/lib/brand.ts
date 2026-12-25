export const IS_STAGING = process.env.NEXT_PUBLIC_APP_ENV === "staging";

export const BRAND_ENV = IS_STAGING ? "staging" : undefined;

export const BRAND_COLOR = IS_STAGING ? { light: "#b36b00", dark: "#ffad33" } : { light: "#2563EB", dark: "#60A5FA" };

export const SPARKLINE_COLOR = IS_STAGING ? BRAND_COLOR : { light: "#0077c2", dark: "#1a9fff" };

export const BRAND_LOGO = IS_STAGING ? "/images/minecraft-stats/logo-staging.svg" : "/images/minecraft-stats/logo.svg";

export const BRAND_FAVICON = IS_STAGING ? "/favicon-staging.ico" : "/favicon.ico";
