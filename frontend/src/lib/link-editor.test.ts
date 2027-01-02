import { describe, expect, it } from "vitest";
import type { LinkPlatformType } from "@/types/link-page";
import { detectPlatform, errorBlockIndex, newBlock, newItem, blockUrl, normalizeUrl, toPayload } from "./link-editor";

const youtube = { id: 1, name: "YouTube", domains: ["youtube.com", "youtu.be"] } as LinkPlatformType;
const shop = { id: 2, name: "Shop", domains: [] as string[] } as LinkPlatformType;

describe("normalizeUrl", () => {
  it("adds the missing scheme", () => {
    expect(normalizeUrl(" youtube.com/@nova ")).toBe("https://youtube.com/@nova");
    expect(normalizeUrl("hello@example.com")).toBe("mailto:hello@example.com");
  });

  it("leaves an explicit scheme for the API to judge", () => {
    expect(normalizeUrl("http://example.com")).toBe("http://example.com");
    expect(normalizeUrl("")).toBe("");
  });
});

describe("detectPlatform", () => {
  it("matches the domain and its subdomains only", () => {
    expect(detectPlatform("www.youtube.com/@nova", [shop, youtube])).toBe(youtube);
    expect(detectPlatform("https://youtu.be/abc", [youtube])).toBe(youtube);
    expect(detectPlatform("https://notyoutube.com", [youtube])).toBeNull();
    expect(detectPlatform("not a link", [youtube])).toBeNull();
  });
});

describe("toPayload", () => {
  it("sends empty fields as null and keeps the order", () => {
    const section = { ...newBlock("section"), title: " Videos " };
    const link = newBlock("link", [newItem(1, "youtube.com/@nova")]);

    const payload = toPayload([section, link]);

    expect(payload[0]).toMatchObject({ title: "Videos", badge: null, description: null });
    expect(payload[1].items[0]).toMatchObject({ url: "https://youtube.com/@nova", label: null });
  });
});

describe("errorBlockIndex", () => {
  it("reads the block out of a field path", () => {
    expect(errorBlockIndex("blocks.3.items.0.url")).toBe(3);
    expect(errorBlockIndex("handle")).toBeNull();
    expect(errorBlockIndex(undefined)).toBeNull();
  });
});

describe("blockUrl", () => {
  it("turns a bare username into a Twitch address for a Twitch block only", () => {
    expect(blockUrl("twitch", "@NovaBuilds")).toBe("https://www.twitch.tv/NovaBuilds");
    expect(blockUrl("twitch", "twitch.tv/nova")).toBe("https://twitch.tv/nova");
    expect(blockUrl("link", "nova")).toBe("https://nova");
  });
});
