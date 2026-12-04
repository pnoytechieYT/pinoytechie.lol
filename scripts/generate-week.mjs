#!/usr/bin/env node
/**
 * Writes the guides for a whole week in ONE run (used by .github/workflows/weekly-guides.yml).
 *
 *   node scripts/generate-week.mjs                    next Monday to next Sunday (Philippine time)
 *   WEEK_START=2026-12-07 node scripts/generate-week.mjs
 *   node scripts/generate-week.mjs --dry              only prints the plan, no AI call
 *
 * For every category in automation/config.json it calls scripts/generate-guide.mjs once, with that category's
 * slot date (config `day`: 1=Mon..7=Sun) as TARGET_DATE. So the one-guide-per-category-per-day rule, the topic queue,
 * the source and number checks and the draft flag are exactly the same as for a single guide.
 *
 * What makes it safe to run more than once (the backup runs):
 *   - a category that already has a guide on its date is skipped, so a second run only fills the gaps;
 *   - one category failing never stops the others, and a failed one is retried once after a pause;
 *   - the guides are spaced out (GAP_SECONDS) so free AI keys do not hit their per-minute limit.
 *
 * It writes .autoguide-week.md (the pull request description: checklist + details) and, for the workflow,
 * the outputs: written, skipped, failed, drafts, week_start, week_end, failed_list.
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";

const DRY = process.argv.includes("--dry");
const GAP_MS = Number(process.env.GAP_SECONDS ?? 30) * 1000;
const RETRY_PAUSE_MS = Number(process.env.RETRY_PAUSE_SECONDS ?? 90) * 1000;
const CHILD_TIMEOUT_MS = Number(process.env.CHILD_TIMEOUT_MINUTES ?? 8) * 60_000;
const REPORT = ".autoguide-week.md";

const PH_MS = 8 * 3600_000;
const phDay = (ms) => new Date(ms + PH_MS).toISOString().slice(0, 10);
const weekday = (day) => ((new Date(`${day}T00:00:00Z`).getUTCDay() + 6) % 7) + 1; // 1=Mon .. 7=Sun
const addDays = (day, n) => new Date(Date.parse(`${day}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const DAY_NAMES = ["", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

// The week to write: the Monday AFTER today (Philippine time). Run on a Sunday it is tomorrow.
const today = phDay(Date.now());
const monday = process.env.WEEK_START?.trim() || addDays(today, 8 - weekday(today));
if (!/^\d{4}-\d{2}-\d{2}$/.test(monday) || weekday(monday) !== 1) {
	console.error(`WEEK_START must be a Monday like 2026-12-07 (got "${monday}")`);
	process.exit(1);
}
const sunday = addDays(monday, 6);

const config = JSON.parse(fs.readFileSync("automation/config.json", "utf8"));
const plan = Object.entries(config)
	.map(([category, c]) => ({ category, label: c.label, day: c.day, time: c.time, date: addDays(monday, c.day - 1) }))
	.sort((a, b) => a.date.localeCompare(b.date) || String(a.time).localeCompare(String(b.time)));

console.log(`[week] ${monday} to ${sunday}, ${plan.length} guides`);
for (const p of plan) console.log(`[week]   ${DAY_NAMES[p.day]} ${p.date} ${p.time}  ${p.category}`);

/** Runs generate-guide.mjs for one slot and returns what happened. */
function runOne(p) {
	const outFile = path.join(os.tmpdir(), `autoguide-out-${p.category}-${Date.now()}.txt`);
	fs.writeFileSync(outFile, "");
	fs.rmSync(".autoguide-report.md", { force: true });
	const res = spawnSync("node", ["scripts/generate-guide.mjs"], {
		env: { ...process.env, CATEGORY: p.category, TARGET_DATE: p.date, TOPIC: "", VIDEO: "", GITHUB_OUTPUT: outFile },
		encoding: "utf8",
		timeout: CHILD_TIMEOUT_MS,
		maxBuffer: 20 * 1024 * 1024,
	});
	process.stdout.write(res.stdout ?? "");
	process.stderr.write(res.stderr ?? "");
	const out = Object.fromEntries(
		fs.readFileSync(outFile, "utf8").split("\n").filter(Boolean).map((l) => [l.slice(0, l.indexOf("=")), l.slice(l.indexOf("=") + 1)]),
	);
	fs.rmSync(outFile, { force: true });
	if (res.status === 0 && out.skipped === "true") return { state: "skipped" };
	if (res.status === 0 && out.slug) {
		const report = fs.existsSync(".autoguide-report.md") ? fs.readFileSync(".autoguide-report.md", "utf8") : "";
		return { state: out.status === "draft" ? "draft" : "ready", slug: out.slug, title: out.title, report };
	}
	// The generator prints "::error title=Auto guide::<message>" when it gives up.
	const msg = `${res.stdout ?? ""}\n${res.stderr ?? ""}`.match(/::error title=Auto guide::(.+)/)?.[1] ?? (res.error ? String(res.error.message) : `exited with code ${res.status}`);
	return { state: "failed", error: msg.slice(0, 400) };
}

const results = [];
if (!DRY) {
	for (const [i, p] of plan.entries()) {
		console.log(`\n[week] (${i + 1}/${plan.length}) ${p.category} for ${p.date}`);
		let r = runOne(p);
		if (r.state === "failed") {
			console.log(`[week] failed (${r.error}). Waiting ${RETRY_PAUSE_MS / 1000}s, then trying once more.`);
			await sleep(RETRY_PAUSE_MS);
			r = runOne(p);
		}
		results.push({ ...p, ...r });
		if (r.state !== "skipped" && i < plan.length - 1) await sleep(GAP_MS); // keep under the free AI rate limits
	}
}

// ---------- the pull request description ----------
const count = (s) => results.filter((r) => r.state === s).length;
const written = results.filter((r) => r.state === "ready" || r.state === "draft");
const failed = results.filter((r) => r.state === "failed");
const drafts = results.filter((r) => r.state === "draft");
const icon = { ready: "✅", draft: "⚠️ draft", skipped: "⏭️ already had one", failed: "❌ failed" };
const when = (r) => `${DAY_NAMES[r.day]} ${r.date}, ${r.time}`;

const lines = [
	`## Guides for ${monday} to ${sunday}`,
	"",
	`Review them once, here. Delete the files you do not want, then merge. A guide goes live at its own date and time (Philippine time); the site hides it until then.`,
	"",
	`- ✅ Ready: ${count("ready")}`,
	`- ⚠️ Draft (has numbers or sources to check): ${drafts.length}`,
	`- ⏭️ Already had a guide that day: ${count("skipped")}`,
	`- ❌ Failed: ${failed.length}`,
	"",
	"### Checklist",
	"",
	"| Goes live | Category | Status | Guide |",
	"| --- | --- | --- | --- |",
	...results.map((r) => `| ${when(r)} | ${r.label} | ${icon[r.state]} | ${r.title ? `${r.title} (\`${r.category}/${r.slug}.md\`)` : r.error ? `_${r.error.replace(/\|/g, "/")}_` : ""} |`),
];
if (drafts.length) {
	lines.push("", "### ⚠️ Drafts: fix before merging", "", "A draft never goes live. Check the points listed in its details below, then delete the `draft: true` line in its file.", "");
	for (const r of drafts) lines.push(`- ${r.label}: ${r.title}`);
}
if (failed.length) {
	lines.push(
		"",
		"### ❌ Not written",
		"",
		"A later backup run tries these again. You can also write one now: Actions > **Auto guide (AI)** > Run workflow, pick the category and type the date.",
		"",
		...failed.map((r) => `- **${r.label}** (${when(r)}): ${r.error}`),
	);
}
if (written.length) {
	lines.push("", "### Details per guide", "");
	for (const r of written) lines.push(`<details><summary><b>${r.label}</b>: ${r.title}</summary>`, "", r.report.replace(/^_AI-drafted.*$/m, "").trim(), "", "</details>", "");
}
if (!DRY) fs.writeFileSync(REPORT, lines.join("\n") + "\n");
else console.log("\n[week] dry run: nothing written");

if (process.env.GITHUB_OUTPUT && !DRY) {
	fs.appendFileSync(
		process.env.GITHUB_OUTPUT,
		[
			`week_start=${monday}`,
			`week_end=${sunday}`,
			`written=${written.length}`,
			`skipped=${count("skipped")}`,
			`failed=${failed.length}`,
			`drafts=${drafts.length}`,
			`failed_list=${failed.map((r) => `${r.label} (${r.date})`).join(", ")}`,
		].join("\n") + "\n",
	);
}
console.log(`\n[week] done: ${written.length} written (${drafts.length} draft), ${count("skipped")} skipped, ${failed.length} failed`);
