import { readFile, writeFile } from "node:fs/promises";
import tailwindcss from "@tailwindcss/postcss";
import postcss from "postcss";

const from = "src/app/globals.css";
const to = "public/discord/cards.css";

// The cards are dark and theme colours resolve on :root, which the renderer does not let us class.
const ROOT_SELECTORS = {
  ".dark": ":root, .dark",
  ".dark[data-env=staging]": ":root:has([data-env=staging]), .dark[data-env=staging]",
};
const darkRoot = {
  postcssPlugin: "dark-root",
  Rule: (rule) => void (rule.selector = ROOT_SELECTORS[rule.selector] ?? rule.selector),
};

// The Discord cards are rendered outside the site, so they need the stylesheet as a file.
const result = await postcss([tailwindcss({ optimize: true }), darkRoot]).process(await readFile(from, "utf8"), { from, to });
await writeFile(to, result.css);

// The link preview renderer reads no CSS: it gets the same variables as data.
const variables = (css, selectors) => {
  const found = {};
  css.walkRules((rule) => {
    if (selectors.includes(rule.selector.replace(/\s+/g, ""))) {
      rule.walkDecls(/^--/, (decl) => void (found[decl.prop.slice(2)] = decl.value));
    }
  });
  return found;
};
const source = postcss.parse(await readFile(from, "utf8"));
const tokens = {
  light: variables(source, [":root", ":root,.light"]),
  staging: variables(source, ['[data-env="staging"]']),
};
await writeFile("src/lib/theme-tokens.json", `${JSON.stringify(tokens, null, 2)}\n`);
