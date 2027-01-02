/** An emoji makes the renderer fetch it from a CDN, with no timeout: names are shown without. */
export const printable = (text: string) => text.replace(/[\p{Extended_Pictographic}\u{FE0F}\u{200D}]/gu, "").trim();
