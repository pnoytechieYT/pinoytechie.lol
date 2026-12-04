# Pinoy Techie (pinoytechie.lol)

Astro + Tailwind CSS v4 site, deployed to GitHub Pages by `.github/workflows/deploy.yml`.

## Run it locally

```bash
npm install
npm run dev        # http://localhost:4321 (shows scheduled posts with a badge)
npm run build      # production build into dist/ (hides scheduled posts)
npm run preview    # serve the production build
```

Requires Node.js 20.3+ (the deploy workflow uses Node 22).

## Writing a post

Posts are organised in one folder per guide topic:

```
src/posts/
  maribank/                  MariBank guides
  gcash/                     GCash guides
  maya/                      Maya guides
  more-banks-ewallets/       Tonik, GoTyme and other banks / e-wallets
  globe-tm/                  Globe / TM guides
  smart-tnt-sun/             Smart / TNT / Sun guides
  dito/                      DITO guides
  more-internet-providers/   PLDT, Converge and other providers
```

Create `src/posts/<topic>/my-new-post.md`. The **folder name is the category** (it must match a `slug` in `src/data/categories.ts`), so `category:` in the frontmatter is optional. The **file name becomes the URL** (`/blog/my-new-post/`), so it never changes when you move a post between folders. File names must be unique across all folders; the build stops with a clear message if two match.

To add a new topic: add it to `src/data/categories.ts`, then create `src/posts/<slug>/`.

```md
---
title: "MariBank vs GCash: which should you use in 2026?"
seoTitle: "MariBank vs GCash in 2026"          # optional, shorter title for Google (50-60 chars)
description: "One or two sentences, 120-160 characters."
pubDate: "2026-11-25T09:00:00+08:00"            # date AND time, always in quotes
# category: "maribank"                           # optional, taken from the folder name; if set it must match the folder
updatedDate: "2026-12-02T14:30:00+08:00"        # optional, set when you change the article
tags: ["MariBank", "Comparison"]
draft: false                                    # true = never published
aiGenerated: true                               # optional internal marker for AI-drafted posts (not shown on the page)
---

Your article in Markdown. Use ## headings, they become the table of contents.
```

### Scheduling

`pubDate` is a date-time. `+08:00` means Philippine time (if you leave the offset off, Philippine time is assumed).

- `pubDate` in the **past or now**: the post is public.
- `pubDate` in the **future**: the post is a scheduled post. It is left out of the blog list, tag pages, its own page, RSS, the sitemap and `llms.txt` until that time passes.
- The deploy workflow rebuilds the site **every 30 minutes**, so a scheduled post goes live within about 30 minutes after its time.
- `draft: true` always hides a post.

GitHub pauses scheduled workflows in a public repo after 60 days with no commits. If scheduled posts ever stop going live, push any commit or press "Run workflow" under the Actions tab.

## Where things live

| What | File |
| --- | --- |
| Site name, nav, referral code and reward, FAQ, social links (YouTube, email, Ko-fi) | `src/data/site.ts` |
| Videos (add, feature, categorize) | `src/data/videos.ts` |
| Markdown plugins (callouts, tables, anchors, code blocks) | `src/plugins/markdown.mjs`, config in `astro.config.mjs` |
| Colors and article typography | `src/styles/global.css` |
| Page `<head>`, Open Graph, JSON-LD | `src/components/seo/Seo.astro`, `src/lib/seo.ts` |
| Post loading, folders and scheduling logic | `src/lib/posts.ts` |
| Guide topics (one per folder in `src/posts/`) | `src/data/categories.ts` |
| Home page sections | `src/components/sections/` |
| Reusable components | `src/components/`: `layout/` (header, footer, hero, breadcrumbs), `seo/`, `ui/` (the shared building blocks: `Button`, `Card`, `Tag`, `Chip`, `Link`, `Badge`, `Eyebrow`, `SectionHeading`, `IconBadge`, `Callout`, plus inputs, modal, table of contents, content section; use these instead of writing `nb-*` classes in pages), `media/` (YouTube, Shorts), `blog/` (post cards, listing, pagination, tags, author), `tools/` (`ToolPage` template, tool card; `tools/donation/` is the shared donate-to-download page, modal and thank-you page, with each tool's guide in `tools/donation/<tool>/`), `sections/` (home), `templates/` (blog hub, category and tag pages) |
| Browser helpers (copy to clipboard, safe sessionStorage, donate-to-download checks) | `src/lib/clipboard.ts`, `src/lib/safe-storage.ts`, `src/lib/donation.ts` |
| Donate-to-download tools (JuanFi Portal and future ones) | one config per tool in `src/data/donations/<slug>-donation.ts`, registered in `src/data/donations/index.ts`; pages are generated at `/tools/<slug>/` and `/tools/<slug>/thanks/`. Backend and how to add a tool: `worker/README.md` |
| Pages | `src/pages/` (about, contact, videos, shorts, search, disclosure, privacy-policy, terms, blog, tools) |
| Every image path (logos, icons, badges, screenshots) | `src/data/assets.ts`. The files are in `public/images/` (`brand/`, `icons/`, `logos/`, `badges/`, `social/`, `animations/`, `tools/<tool>/`). `favicon.ico` and `apple-touch-icon.png` stay in the `public/` root |
| Tools section (the /tools/ page is grouped; the "Tools" nav dropdown is one flat list of all tools) | `src/data/tools.ts`: one entry per tool (name, link, description, optional icon in `public/images/tools/<tool>/`). Every tool page is built with `<ToolPage>`, see "Add a new tool" below |
| Ko-fi button (footer, About, Contact) | `src/components/ui/KofiButton.astro`, link in `social.kofi`, animated sticker `public/images/social/kofi.webp` |

## Routine updates

- New MariBank promo terms: edit the `referral` block in `src/data/site.ts` and bump `referral.updated`.
- New Maya promo terms or username: edit the `mayaReferral` block in `src/data/site.ts` and bump `mayaReferral.updated` (the Maya guides and sidebar read from it; the reward amount is also written in the text of `src/posts/maya/maya-referral-code-guide-50-reward.md`).
- Add your contact email: set `social.email` in `src/data/site.ts` (it appears on Contact, About, Privacy and in schema).
- Legal pages changed: bump `legalUpdated` in `src/data/site.ts`.

## Markdown features in posts

Everything below is styled automatically in `src/styles/global.css`.

```md
## Heading 2 / ### Heading 3 / #### Heading 4      (h2-h4 get a # link on hover; h2/h3 fill "On this page")
**bold**  *italic*  ~~strike~~  `inline code`  <mark>highlight</mark>  <kbd>Ctrl</kbd>  H<sub>2</sub>O
- bullets, 1. numbered, nested lists, and task lists:  - [x] done  - [ ] todo
| Tables | with | alignment |   (wrapped in a scrollable box on phones)
> Quote
> [!TIP] Optional title
> Callout text.            (also NOTE, INFO, IMPORTANT, WARNING, CAUTION, EXAMPLE)
![Alt text](/image.png "Caption shown under the image")
Footnote[^1]  ...  [^1]: The footnote text.
<details><summary>Click to expand</summary>Hidden text</details>
--- (divider)
```

Fenced code blocks get syntax highlighting, a language label and a Copy button.
Leftover `[citation:7]` tags pasted from AI tools are removed automatically.

## Videos

Edit `src/data/videos.ts`. Set `featured: true` to pin a video at the top of `/videos/`
(the first featured video is also the one on the home page). Give videos a `category`
and filter buttons appear on `/videos/` automatically.

## Add a new tool

Every tool page uses one template, `src/components/tools/ToolPage.astro`, so they all look the same: header, the tool, guide sections, related guides, last updated, and a side column with "On this page".

**Interactive tool (calculator, converter...)**
1. Add one entry to a group in `src/data/tools.ts` (name, `href`, description, badge letter, optional icon).
2. Create `src/pages/tools/<slug>.astro` and copy `savings-interest-calculator.astro`. Put the tool in `<Fragment slot="tool">`, the guide in `<ContentSection>` blocks, and fill `toc`, `related` and `updated`.
3. Use the shared `Card`, `Button`, `Chip`, `TextInput` from `src/components/ui/` for the tool itself.

**Download tool (donate to download)**: follow `worker/README.md`. It is one config file, one guide component and one line in `wrangler.toml`; the page is generated with the same template.

Both kinds appear on `/tools/` and in the navigation automatically.
