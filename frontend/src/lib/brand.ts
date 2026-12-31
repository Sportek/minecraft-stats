export const IS_STAGING = process.env.NEXT_PUBLIC_APP_ENV === "staging";

// Staging looks like production; NEXT_PUBLIC_STAGING_THEME=orange brings its own colours back.
export const ORANGE_THEME = IS_STAGING && process.env.NEXT_PUBLIC_STAGING_THEME === "orange";

export const BRAND_ENV = ORANGE_THEME ? "staging" : undefined;

export const BRAND_COLOR = ORANGE_THEME ? { light: "#b36b00", dark: "#ffad33" } : { light: "#2563EB", dark: "#60A5FA" };

export const SPARKLINE_COLOR = ORANGE_THEME ? BRAND_COLOR : { light: "#0077c2", dark: "#1a9fff" };

export const BRAND_LOGO = ORANGE_THEME ? "/images/minecraft-stats/logo-staging.svg" : "/images/minecraft-stats/logo.svg";

export const BRAND_FAVICON = ORANGE_THEME ? "/favicon-staging.ico" : "/favicon.ico";
