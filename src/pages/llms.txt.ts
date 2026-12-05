import type { APIContext } from "astro";
import { getPosts } from "@/lib/posts";
import { siteData } from "@/data/site";

// A plain-text site summary for AI assistants and crawlers (llmstxt.org convention).
export function GET(context: APIContext) {
	const site = context.site!.toString().replace(/\/$/, "");
	const posts = getPosts();
	const { referral, mayaReferral } = siteData;

	const lines = [
		`# ${siteData.name}`,
		"",
		`> ${siteData.description}`,
		"",
		"Pinoy Techie is a YouTube channel about the Philippines: facts and stories in long videos and Shorts. It began with tech how-tos (MariBank, Piso WiFi, gadgets) and now focuses on Philippine facts and stories. This website hosts the videos and Shorts plus written MariBank, GCash and Maya guides.",
		"",
		"Independent site. Not affiliated with MariBank, Sea Group, Maya, GCash or their parent companies. Not financial advice.",
		"",
		"## Key pages",
		"",
		`- [MariBank referral code ${referral.code}](${site}/): code, reward (${referral.bonus} after a ${referral.minDeposit} deposit kept ${referral.holdDays} days), steps and FAQ. Updated ${referral.updated}.`,
		`- [Maya referral code ${mayaReferral.username}](${site}/blog/maya-referral-code-guide-50-reward/): ${mayaReferral.bonus} voucher for new users who upgrade and make a first transaction. Updated ${mayaReferral.updated}.`,
		`- [All guides](${site}/blog/): every article, grouped as Banks & E-Wallets (MariBank, GCash, Maya, more) and Internet Providers (Globe/TM, Smart/TNT/Sun, DITO, more)`,
		`- [Free Tools](${site}/tools/): tools, grouped like the guides (Banks & E-Wallets)`,
		`- [Savings calculator](${site}/tools/savings-interest-calculator/): compare after-tax interest for MariBank, Maya and GCash GSave partner banks; every rate shows its date and source`,
		`- [Videos](${site}/videos/): Philippine facts and stories, plus earlier tech how-tos`,
		`- [Shorts](${site}/shorts/): quick Philippine facts, Filipino stories and viral moments`,
		`- [About](${site}/about/): what the channel makes and how guides are written`,
		`- [How we verify and update guides](${site}/editorial-policy/): sources, fact checks, how AI is used and checked, corrections`,
		`- [Referral disclosure](${site}/disclosure/): how the site earns`,
		`- [Contact](${site}/contact/)`,
		"",
		"## Guides",
		"",
		...posts.map(
			(p) => `- [${p.meta.title}](${site}/blog/${p.slug}/): ${p.meta.description}`,
		),
		"",
	];

	return new Response(lines.join("\n"), {
		headers: { "Content-Type": "text/plain; charset=utf-8" },
	});
}
