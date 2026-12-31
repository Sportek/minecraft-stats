import { describe, expect, it } from "vitest";

import type { LinkItem, LinkPage } from "@/types/link-page";
import { itemName, linkPageUrl, officialProfiles, readableOn, keyColors } from "./link-page";

const youtube = { id: 1, name: "YouTube", iconUrl: null, color: "#ff0033" };
const item = (url: string, fields: Partial<LinkItem> = {}): LinkItem => ({
  id: 1,
  label: null,
  url,
  platform: null,
  ...fields,
});

describe("link page helpers", () => {
  it("names a link after its label, then its type, then its address", () => {
    expect(itemName(item("https://a.com", { label: "Shop", platform: youtube }))).toBe("Shop");
    expect(itemName(item("https://a.com", { platform: youtube }))).toBe("YouTube");
    expect(itemName(item("https://www.example.com/"))).toBe("example.com");
    expect(itemName(item("mailto:hello@example.com"))).toBe("hello@example.com");
  });

  it("builds the address on the domain of the page language", () => {
    expect(linkPageUrl({ handle: "nova", locale: "fr" })).toBe("https://minecraft-stats.fr/@nova");
    expect(linkPageUrl({ handle: "nova", locale: "es" })).toBe("https://minecraft-stats.com/es/@nova");
  });

  it("only advertises platform profiles from link and icon blocks", () => {
    const profile = item("https://youtube.com/@nova", { platform: youtube });
    const blocks = [
      { type: "link", items: [profile] },
      { type: "icons", items: [profile, item("https://example.com")] },
      { type: "card", items: [item("https://youtu.be/video", { platform: youtube })] },
    ];

    expect(officialProfiles({ blocks } as LinkPage)).toEqual(["https://youtube.com/@nova"]);
  });

  it("picks a readable text color", () => {
    expect(readableOn("#53fc18")).toBe("#09090b");
    expect(readableOn("#010101")).toBe("#ffffff");
  });
});

describe("keyColors", () => {
  it("keeps white text on brand colours, darkening the face until it reads", () => {
    expect(keyColors("#5865f2").text).toBe("#ffffff");
    const youtube = keyColors("#ff0033");
    expect(youtube.text).toBe("#ffffff");
    expect(youtube.face).not.toBe("#ff0033");
  });

  it("uses dark text on pale colours, unchanged", () => {
    expect(keyColors("#53fc18")).toEqual({ face: "#53fc18", text: "#09090b" });
    expect(keyColors("#00a0ff")).toEqual({ face: "#00a0ff", text: "#09090b" });
  });
});
