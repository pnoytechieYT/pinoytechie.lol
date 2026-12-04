# AI guide automation

Writes next week's guides **all at once, every Sunday**, and opens **one Pull Request** for you to review. Times are Philippine time.

## How the week works
- **Sunday 8:07 AM**: the "Weekly guides (AI)" workflow writes one guide for every slot below, for next Monday to next Sunday, and opens one Pull Request (branch `auto-guide/week-YYYY-MM-DD`). You review it once, delete any file you do not want, and merge.
- Each guide gets its slot as its `pubDate`. The site hides it until then and the 30-minute deploy publishes it, so merging on Sunday is safe. Merge later than a slot and that guide goes live right away.
- **Backups** at Sunday 6:07 PM and Monday 6:07 AM fill in only what is missing. They add to the same Pull Request, never a second one.
- **Alerts**: a guide that could not be written is listed in the Pull Request, and an Issue is opened (GitHub emails you). The Issue closes itself when the backups fill the gap. A guide with numbers or sources to check is still in the Pull Request, marked `draft: true` with a warning in its checklist row.
- The AI topic queue refills itself inside the same Pull Request when a category runs out. A category writes one guide per week, so topics never repeat inside a week.
- Run it by hand: Actions > **Weekly guides (AI)** > Run workflow (optionally type the Monday to write).
- One-off guide (your own topic, a video or a date): Actions > **Auto guide (AI)** > Run workflow, as before.
- Rate limits: the 8 guides are spaced 30 seconds apart and a failed one is retried once after 90 seconds. A Gemini key (free) is enough. Tune with `GAP_SECONDS` and `RETRY_PAUSE_SECONDS` in `scripts/generate-week.mjs`.

| Day | Time | Category | Group |
| --- | --- | --- | --- |
| Monday | 12:00 PM | MariBank | Banks & E-Wallets |
| Tuesday | 12:00 PM | GCash | Banks & E-Wallets |
| Wednesday | 12:00 PM | Maya | Banks & E-Wallets |
| Thursday | 12:00 PM | More Banks & E-Wallets | Banks & E-Wallets |
| Friday | 12:00 PM | Globe / TM | Internet Providers |
| Saturday | 12:00 PM | Smart / TNT / Sun | Internet Providers |
| Sunday | 9:00 AM | DITO | Internet Providers |
| Sunday | 12:00 PM | More Internet Providers | Internet Providers |

The weekly slot (day + time) of each category lives in `automation/config.json` (`day` 1=Mon..7=Sun, `time` HH:MM). The run times live in `.github/workflows/weekly-guides.yml`. Each category is one folder in `src/posts/<slug>/`:
`maribank`, `gcash`, `maya`, `more-banks-ewallets`, `globe-tm`, `smart-tnt-sun`, `dito`, `more-internet-providers`.

## One-time setup
1. Create a free key at Google AI Studio (Gemini). Backups: **GitHub Models works with no key** (the workflow has `models: read`). Optional: Groq, Mistral, DeepSeek keys.
2. GitHub repo > Settings > Secrets and variables > Actions > **New repository secret**: `GEMINI_API_KEY` (and optionally `GROQ_API_KEY`, `MISTRAL_API_KEY`, `DEEPSEEK_API_KEY`).
3. GitHub repo > Settings > Actions > General > Workflow permissions: **Read and write permissions** and tick **Allow GitHub Actions to create and approve pull requests**.
4. Test it: Actions tab > **Weekly guides (AI)** > Run workflow. Check the Pull Request it opens.

## Files you maintain
- `automation/facts.json`: your verified numbers (`global`, `banks`, `providers`, or one list per category). **The AI may only use numbers from here and from your existing posts.** Update it whenever something changes.
- `automation/topics.json`: your own topic list (optional, 7 starter topics per category).
- `automation/topics-ai/<category>.json`: topics the AI proposed. **You don't write these.** When a category's queue is empty, the AI proposes about 10 new topics and they arrive in the same Pull Request as that day's guide.
- `automation/config.json`: what each category is about (used in the AI prompt).

## Checks before every Pull Request
After the AI writes a guide, the workflow builds the whole site and checks every internal link. The result is written at the bottom of the
Pull Request ("Link check"). If the build or a link fails, the PR says so, and in `publish` mode the guide is sent as a PR instead of going live.

## Choosing your own topic
Actions > **Auto guide (AI)** > Run workflow > fill **Topic** with one sentence, for example `How to open a line on the Smart 5G Max WiFi`, and pick the category.
Leave it empty and the next unwritten topic from the queue is used. A typed topic does not use up the queue. Typos are fine: the AI writes a clean title and the web address comes from that title.
The AI still has no verified facts about a product unless they are in `automation/facts.json` or an existing post, so it writes a general guide and tells readers to check the official app or website. Add the product's details to `facts.json` first if you want specifics.

## Embedding a video you choose
In the same Run workflow form, paste a YouTube link into **Video** (watch, youtu.be, shorts or embed links all work, or the 11-character id). It is embedded at the end of the guide, with a typed topic or a queued one. The PR report tells you if YouTube could not confirm the video (wrong, private or deleted), so check it before merging. Empty = no video, unless a queued topic has its own or the site finds a clear match.

## Pairing a topic with your own video
Add `"video": "<YouTube id>"` to a topic in `topics.json` (the 11 characters after `v=` in the video's address). The guide then shows that video at the end.
Several queued topics are already paired with videos from your channel.

## Safety nets
- Any peso amount, percentage, speed (Mbps/GB) or USSD code that is not in `facts.json` or your existing posts => the post is saved with `draft: true` and the PR lists what to check.
- External links and unknown internal links are removed. Invented "Sources" sections are removed.
- Every post gets `aiGenerated: true` (an internal marker only; nothing is shown on the page. The policy pages say how AI is used).
- **Sources are required.** The AI can only pick source ids from `automation/sources.json` (official sites). The script writes the "Sources" section and checks the pages open. No valid source => `draft: true`. Add or correct entries in that file; prefer the exact page you checked.
- **One guide per category per day.** Drafts and scheduled posts count. If the day is taken the run writes nothing. A manual run with no date picks the category's next free weekly slot; type a date (YYYY-MM-DD) to choose one.
- A very late run (after midnight in Manila) still writes for the correct day.
- A category with no live post stays hidden from the menu and hub, its page is `noindex`, and it is left out of the sitemap, until its first post goes live.

## Modes
Repository variable `AUTO_GUIDE_MODE`: `pr` (default, review first) or `publish` (commit to main; the 30-minute deploy picks it up).

## Local test (no API call)
`node scripts/generate-guide.mjs globe-tm --dry`
