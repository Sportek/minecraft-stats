# SEO Blog Automation — Playbook

This file is the single source of truth for the scheduled agent that writes multilingual SEO blog
articles for Minecraft-Stats. The agent reads this file at the start of every run and follows
it step by step. Edit this file to change the behaviour.

## Mission

Once per run, produce **one** high-quality, original SEO article **in every language the site
supports** and create it as a single **draft** (with all its translations) via the API. **Do not
publish** — Gabriel reviews drafts in the admin and publishes manually.

Quality over quantity. One excellent, data-backed article beats three generic ones. If you
cannot produce something genuinely useful this run, create the best draft you can and flag your
concerns in the summary.

**Every run must (a) illustrate the article (step 5), (b) have it reviewed by a second agent
(step 6) and (c) produce it in every supported language.** An image that fails to generate never
aborts the run: drop it and say so in the report.

### Languages — generate them all

The blog supports per-locale translations. **Produce the article in every supported content
locale, every run.** The current locales are:

| Locale | Language | Home domain                |
| ------ | -------- | -------------------------- |
| `en`   | English  | minecraft-stats.com        |
| `fr`   | French   | minecraft-stats.fr         |
| `es`   | Spanish  | minecraft-stats.com/es     |

- **`en` is the primary language** (`defaultLocale`): write the article natively in English first,
  then translate it **faithfully and natively** (not word-for-word) into every other locale —
  same structure, headings, data and placeholders, idiomatic in each language.
- A reader on a domain whose translation is missing falls back to the primary language, so always
  ship at least the `en` translation; ship the others too so French readers get French.
- If the site adds a locale later, add its code to this table and the create payload — the agent
  then covers it automatically. (The backend only accepts locales it supports and rejects others.)

## Configuration

`.fr` and `.com` share the same backend/database, so reading and writing both target the `.fr`
API; published articles appear on both domains.

| Variable          | Value                                   | Purpose                                         |
| ----------------- | --------------------------------------- | ----------------------------------------------- |
| `MCSTATS_API_URL` | `https://api.minecraft-stats.fr/api/v1` | REST API (used for the authed write + upload)   |
| `MCSTATS_TOKEN`   | `oat_…` (env secret)                    | API token of a `writer`/`admin` account         |
| `KIE_API_KEY`     | `…` (env secret)                        | kie.ai key for Nano Banana Pro cover generation |

- **MCP (reads):** the Minecraft-Stats MCP is connected to this routine (read-only). Prefer its
  tools — `getPosts`, `getPostsBySlug`, `getServers`, `getServersPaginate`, `getServerStats`,
  `getGlobalStats`, `getCategories` — for discovery, dedup, and gathering live data.
- **REST (write):** publishing/creating is NOT available via MCP. The single create call uses
  the REST API with `MCSTATS_TOKEN`.
- Internal links should point to the locale's home domain: the **English** translation links to
  `https://minecraft-stats.com`, the **French** one to `https://minecraft-stats.fr`, and the
  **Spanish** one to `https://minecraft-stats.com` (Spanish has no dedicated domain). Each domain
  serves every language, so any of them resolves — matching the domain to the language is cleanest.

## Step-by-step

### 1. Survey what already exists

- Use MCP `getPosts` to list existing published articles (titles, slugs, angles).
- Also fetch drafts via REST so you never duplicate a pending one:
  `GET {MCSTATS_API_URL}/admin/posts?status=all&limit=100` with `Authorization: Bearer {MCSTATS_TOKEN}`.
- This combined list is the authoritative "already covered" set.

### 2. Find the topic (signal-driven ideation)

Don't invent a topic from thin air — **discover** one from real signals, then frame it as an
archetype. The archetype is how you _frame_ the signal, not the starting point. Run this funnel:

**2a. Mine our own data first (the moat).** This is the unique angle no competitor can copy.
Via MCP, scan for what's genuinely newsworthy _this run_:

- **Biggest mover** — the server with the largest weekly/monthly growth, or the sharpest drop
  (`getServers`/`getServersPaginate` + `getServerStats`, growth stats).
- **Milestone / record just crossed** — a server passing a round number (10k/50k peak), a new
  all-time peak, or a category total crossing a threshold (`getGlobalStats`, `getCategories`).
- **Fast-climbing newcomer**, or an unusual pattern (weekend vs weekday, month-over-month shift).
  Keep 3–5 candidate "data angles", each backed by a striking real number.

**2b. Pull external trend & demand signals.** Confirm a candidate matches real-world interest, or
surface a fresher angle. These sources are **verified to work in this environment** (see tool
notes below):

- **New Minecraft versions/features — timely, high demand.** WebFetch
  `https://minecraft.wiki/w/Java_Edition` for the current release, then
  `https://minecraft.wiki/w/Java_Edition_<version>` for its changelog. New mobs/features drive
  predictable search spikes ("what's new in `<version>`", "update your server to `<version>`").
- **Long-tail search demand.** WebSearch real user questions — `how to …`, `why is …`,
  `best … 2026`. The related-question cluster that comes back is both your outline and proof of
  demand.
- **Rising server genres & names.** WebSearch `best Minecraft <genre> servers 2026` or
  `trending Minecraft servers <month> 2026`. Surfaces hot game modes (e.g. lifesteal, oneblock)
  and server names even though the list sites block direct fetching.
- **Community discussion.** WebSearch `reddit admincraft <topic> 2026` for what admins/players
  actively debate (hosting, lag, software). Qualitative signal only.
- **Opportunistic macro trends.** WebFetch `https://trends.google.com/trending/rss?geo=US`; act
  only if a Minecraft-adjacent term actually spikes (usually none — never force it).

**2c. Pick & frame.** Choose the single best topic by combining: a striking real number we own
(2a) ✚ proven search demand or timeliness (2b) ✚ not already covered (step 1) ✚ fills an
under-represented archetype (`content-types.md`; tie-break for variety — don't repeat last run's
type). Settle on one specific, search-worthy topic with a clear primary keyword.

**Tool notes (this environment).** WebSearch is Google-style, **US-only**, and knows the current
month/year — include the year (and month for trends) in queries for fresh results, and **don't
use the `site:` operator** (it's ignored; put the site name in as a plain keyword instead).
WebFetch only works reliably on **minecraft.wiki** and the Google Trends RSS URL above — Reddit,
minecraft.net, and server-list sites are bot-blocked, so reach those **through WebSearch** rather
than fetching them directly.

### 3. Gather real data (our SEO moat)

Original, factual data is what ranks. Via MCP:

- `getServers` / `getServersPaginate` for real servers, names, rankings, player counts.
- `getServerStats` for a server's history/growth; `getGlobalStats` for site-wide trends.
- Available dynamic placeholders: `GET {MCSTATS_API_URL}/posts/placeholders/list`. Tokens like
  `%PLAYER_COUNT_REALTIME_<serverId>%` are resolved server-side at render time, so the published
  article always shows **live** numbers. Use them wherever it keeps the content fresh.
- You may use WebSearch for general Minecraft context, but never invent server names or numbers —
  every concrete figure must come from the API or a live placeholder.

### 4. Test what you write about

Whenever the article explains how to do something technical, **do it first** in this container and
write from what actually happened.

- Run the real software (for a server guide: the official or Paper server jar, with the Java version
  it requires, installed in the container if needed). Keep the server local (`server-ip=127.0.0.1`),
  and stop it when done. The repository owner approves setting `eula=true`
  (https://aka.ms/MinecraftEULA) for this throwaway local test server.
- Save the exact commands, config lines and log output. Every code block in the article must come
  from something you ran or a file the software generated; trim it, never invent it.
- If something cannot be tested here (in-game views need a paid Minecraft client), say so in the
  report and do not claim or illustrate it as tested.

### 5. Write the article in every language (Markdown)

**5a. Write the primary (English) version.**

- **Title**: 50–60 chars, includes the primary keyword, compelling.
  When a title carries a year, use the year the article will be read in: from December on, the
  next one.
- **Excerpt**: 140–160 chars — becomes the meta description; must stand alone and entice.
- **Body**: 900–1800 words of genuinely useful Markdown, as long as the topic justifies. Logical
  H2/H3 structure, short paragraphs, lists/tables where helpful, fenced code blocks (with a language
  tag) for tested commands and config. Natural keyword usage — no stuffing.
- **Internal links**: at least 2 to relevant `https://minecraft-stats.com` pages (a server page,
  the blog, a category).
- **Tone**: helpful, factual, English-native. Not promotional fluff, not obviously AI-generated.
- Plan the images while writing: note where a reader would understand faster by seeing something.

**5b. Translate into every other supported locale (see the Languages table).**

- Produce a **native, idiomatic** translation of the title, excerpt and full body — not a literal
  word-for-word one. Keep the same structure, headings, data, tables and reading level. Localize
  the primary keyword to how people actually search in that language.
- **Keep every placeholder token identical** (e.g. `%PLAYER_COUNT_REALTIME_2%`). They are resolved
  server-side at render time and must stay byte-for-byte the same across languages.
- **Internal links**: point each translation at its own home domain (English → `minecraft-stats.com`,
  French → `minecraft-stats.fr`, Spanish → `minecraft-stats.com` — Spanish has no dedicated domain
  and is served on the international `.com` host).
- **Don't set a slug** — the backend generates a clean, unique slug per locale from each title (so the
  French translation gets a French URL). Only set one if you need a specific slug.

### 6. Illustrate the article

Aim for **3 to 5 images inside the body**, each placed right after the paragraph it illustrates,
plus the cover. No filler: an image that teaches nothing is left out. Mix the three kinds:

1. **Infographics (HTML/CSS)** — comparisons, steps, charts built from real data. Follow the site's
   look: background `#09090b`, text `#fafafa`, muted `#3f3f46`, accent `#1aa3ff`, Inter. Render with
   KubotCloud: `POST https://api.kubot.cloud/render` with
   `Authorization: Bearer ${RENDER_API_KEY:-dummy}` and JSON
   `{"html": "...", "css": "body{margin:0}...", "width": 1200, "deviceScaleFactor": 2}`; the response is
   a PNG. If the service refuses or is unreachable, render the same HTML with the container's
   Playwright Chromium and mention it in the report. Text inside an image is translated, so render
   one version per locale.
2. **Screenshots of real things** — public pages of minecraft-stats.com (Playwright, 1280x720), or
   the output of what you ran in step 4, typeset as a terminal window from the real log. Never
   capture admin or signed-in pages. Remove IP addresses, tokens, usernames and local paths.
3. **Illustrations** — at most two in the body, only when a section truly gains from one, drawn in
   HTML/SVG or generated with kie.ai from a prompt written for that section.

#### The cover: a different one every time

First look at the covers of the last 10 posts side by side (`getPosts`, then build a contact sheet).
The new cover must not use the composition **or** the dominant colour of any of the last 3.

Pick one family, then design it around this article:

| Family | What it shows | Good for |
| --- | --- | --- |
| **Scene** | A bright, original block-world scene staging the subject (place, time of day, action) | guides, server types |
| **Live data** | Large real curves, podium or comparison from the API, with server names and numbers | rankings, growth, trends |
| **Capture** | A tilted window with a real file, log or site page from this article, on a bold gradient | how-to, technical |
| **Big figure** | One huge real number or before/after, with simple shapes | data stories |

- **Colour:** lively. Vary the background from run to run (sky blue, sunset orange, violet, green,
  coral, light). The site blue `#1aa3ff` may appear as an accent, never as the default navy-on-blue look.
- **No sentences in the cover:** one image serves every language. Names, numbers and code are fine.
- Data and captures are real. 16:9, rendered at 1600x900 (HTML/CSS) or 2K (kie.ai).
- Never copy game textures, logos of other products or other sites' art.

Never take images from other websites. Look at every image before uploading it and redo any that is
cropped, unreadable or wrong. Keep them within 1920x1080 (taller images get shrunk).

**Upload** each one (at most 10 per minute):

```
POST {MCSTATS_API_URL}/uploads/image
Authorization: Bearer {MCSTATS_TOKEN}
Content-Type: multipart/form-data   (form field name: image)
```

The response is `{ "url": "/images/blog/<uuid>.webp" }`. Use that relative `url` as `coverImage`.
Inside the Markdown body, relative paths do not resolve, so use the absolute form
`![descriptive alt text](https://minecraft-stats-prod.s3.ca-central-1.amazonaws.com/images/blog/<uuid>.webp)`
and check that it answers 200.

#### Generating illustrations (kie.ai, Nano Banana Pro)

1. **Write a fresh prompt** for this article: name the concrete subject and setting, the camera angle,
   the light and two or three dominant colours, and say "no text, no watermark, no logos, 16:9".
   Do not reuse a previous prompt, and do not default to bar charts on a dark background.
2. **Create the task:**

   ```
   POST https://api.kie.ai/api/v1/jobs/createTask
   Authorization: Bearer {KIE_API_KEY}
   Content-Type: application/json

   {
     "model": "nano-banana-pro",
     "input": {
       "prompt": "<image prompt>",
       "aspect_ratio": "16:9",
       "resolution": "2K",
       "output_format": "jpg"
     }
   }
   ```

   Expect `code: 200`; read `data.taskId`.

3. **Poll for the result:** `GET https://api.kie.ai/api/v1/jobs/recordInfo?taskId={taskId}` with
   `Authorization: Bearer {KIE_API_KEY}`. Wait a few seconds between polls (generation usually
   takes ~10–40 s). Read `data.state`:
   - `waiting` / `queuing` / `generating` → keep polling (cap at ~10 tries, ~90 s total).
   - `success` → parse `data.resultJson` (a JSON **string**) and take `resultUrls[0]`.
   - `fail` → log `data.failMsg`, skip the cover (continue without `coverImage`), and note it in
     the summary. A draft with no cover is fine; a failed run is not.
4. Download `resultUrls[0]` and upload it as above. Never link a raw kie.ai URL (they expire).

### 7. Review with a second agent

Before creating the draft, launch **one subagent** that did not write the article. Give it the three
Markdown files, a rendered preview screenshot of each, the raw data and logs, and this checklist:

- every figure matches the API data; every command and code block matches the logs;
- every link answers and leads to what its text promises;
- every image loads, is readable, is relevant where it sits and has alt text;
- **is the cover clearly different from the previous ones?** Put it next to the last 10 covers: if
  its composition or dominant colour resembles one of the last 3, or it looks dull or generic, redo it;
- title and excerpt lengths, no duplicate of an existing post, the three translations say the same
  thing and keep identical placeholders;
- suggestions for additions **only** when a reader would clearly miss something.

Fix what it finds, once. List anything still doubtful in the report. The reviewer only reads: it
never calls the write API.

### 8. Create the draft with all its translations (REST)

One call creates the post and every translation at once. The text fields (`title`, `slug`,
`content`, `excerpt`) live **inside each `translations[]` entry**; `coverImage` and `defaultLocale`
are shared by the whole post.

```
POST {MCSTATS_API_URL}/admin/posts
Authorization: Bearer {MCSTATS_TOKEN}
Content-Type: application/json

{
  "defaultLocale": "en",
  "coverImage": "<url from step 6, omit if generation failed>",
  "translations": [
    {
      "locale":  "en",
      "title":   "<English title>",
      "content": "<English markdown body>",
      "excerpt": "<English meta description>"
    },
    {
      "locale":  "fr",
      "title":   "<French title>",
      "content": "<French markdown body>",
      "excerpt": "<French meta description>"
    },
    {
      "locale":  "es",
      "title":   "<Spanish title>",
      "content": "<Spanish markdown body>",
      "excerpt": "<Spanish meta description>"
    }
  ]
}
```

- Include **one `translations` entry per supported locale** (Languages table) — at minimum the
  `defaultLocale` one; ideally all of them. `slug` is optional (auto-generated per locale); omit it.
- `defaultLocale` must match a locale present in `translations` (it's the fallback language).
- Expect `201`. The post is created with `published: false`. **Do NOT call the publish endpoint.**
- A `422` with `"A translation in the primary language is required."` means the `defaultLocale`
  entry is missing from `translations` — add it.

### 9. Report

Output a short summary: chosen content type, title, primary keyword, **the languages generated**
(e.g. `en`, `fr`), word count, the images (kind and stored path, or why one was skipped), what was tested and what
was not, the reviewer's findings, the draft's id and per-locale slugs, and the review URL
`https://minecraft-stats.com/admin/posts`. Flag any quality concerns (including any translation you
were unsure about).

## Guardrails

- One article per run. Never publish. Never edit or delete existing posts.
- Never commit or print the tokens. Treat `MCSTATS_TOKEN` and `KIE_API_KEY` as secrets.
- The cover image is best-effort: if `KIE_API_KEY` is missing or generation fails, create the
  draft without `coverImage` rather than aborting the run.
- If the API returns 401/403, stop and report — the token is missing/expired or lacks the role.
- Dedup relies on the live post list (step 1), not on any local file, because each cloud run
  starts from a fresh checkout.
