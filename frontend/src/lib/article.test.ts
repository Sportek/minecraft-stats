import { describe, expect, it } from "vitest";
import { keepPunctuation, readingMinutes, withHeadingIds } from "./article";

describe("readingMinutes", () => {
  it("counts words, not markup, and never says zero", () => {
    expect(readingMinutes("")).toBe(1);
    expect(readingMinutes(`<p class="a b c">${"word ".repeat(1000)}</p>`)).toBe(5);
  });
});

describe("keepPunctuation", () => {
  it("keeps a French mark with the word before it, and leaves the rest alone", () => {
    expect(keepPunctuation("Titre : la suite ?")).toBe("Titre\u00a0: la suite\u00a0?");
    expect(keepPunctuation("type :smile: here")).toBe("type :smile: here");
  });
});

describe("withHeadingIds", () => {
  it("gives each titled h2 an id and lists it as plain text", () => {
    const { html, entries } = withHeadingIds('<h2 id="old">A &amp; <em>B</em></h2><p>x</p><h2></h2><h2>%SERVER_NAME_1% in brief</h2>');
    expect(entries).toEqual([
      { id: "section-1", title: "A & B" },
      { id: "section-2", title: "in brief" },
    ]);
    expect(html).toBe('<h2 id="section-1">A &amp; <em>B</em></h2><p>x</p><h2></h2><h2 id="section-2">%SERVER_NAME_1% in brief</h2>');
  });

  it("handles the raw HTML of old articles", () => {
    expect(withHeadingIds("<h1>Top</h1>").html).toBe('<h2 id="section-1">Top</h2>');
    expect(withHeadingIds("<h3>Only</h3>")).toEqual({ html: '<h3 id="section-1">Only</h3>', entries: [{ id: "section-1", title: "Only" }] });
  });
});
