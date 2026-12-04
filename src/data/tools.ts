/**
 * The tools section (/tools/). Tools are one flat list (no categories), shown on the /tools/ page and in the
 * "Tools" dropdown of the navigation.
 *
 * To add a tool: create its page with <ToolPage> (src/components/tools/ToolPage.astro), then add one entry to
 * `allTools` below. Nothing else needs editing.
 * "Donate to download" tools are added automatically from src/data/donations/ (their `listing`).
 */
import { assets } from "./assets";
import { donationTools, toolPath } from "./donations";

export interface Tool {
	name: string;
	href: string;
	/** one sentence, shown on the /tools/ page */
	description: string;
	/** optional image (in /public). Shown instead of the badge letter in the nav, on /tools/ and in the page header */
	icon?: string;
	/** 1-2 characters shown in the nav dropdown and on the card, like the letter badge of a guide category */
	badge: string;
}
/** Every tool in one flat list, in /tools/ order (used by the /tools/ page and the navigation menu). */
export const allTools: Tool[] = [
	{
		name: "Savings calculator",
		href: "/tools/savings-interest-calculator/",
		description: "See what your savings earn in MariBank, Maya and GCash GSave partner banks after the 20% tax. Every rate shows its date and source.",
		badge: "S",
		icon: assets.tools.savingsCalculator.icon,
	},
	// "Donate to download" tools are added automatically from src/data/donations/ (their `listing`).
	...donationTools.map((t) => ({ name: t.name, href: toolPath(t), description: t.listing.description, badge: t.listing.badge, icon: t.listing.icon })),
];

/** The tool whose page lives at `href` (used by ToolLayout). Throws at build time if a tool page has no entry above. */
export function getTool(href: string): Tool {
	const tool = allTools.find((t) => t.href === href);
	if (!tool) throw new Error(`No tool with href "${href}" in src/data/tools.ts. Add it there first.`);
	return tool;
}
