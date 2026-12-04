/**
 * The tools section (/tools/). Tools are grouped on the /tools/ page only. The "Tools" dropdown in the
 * navigation is one flat list of every tool (no group headings).
 *
 * To add a tool: create its page with <ToolPage> (src/components/tools/ToolPage.astro), then add one entry to
 * a group below (or add a new group). Nothing else needs editing.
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
export interface ToolGroup {
	label: string;
	tools: Tool[];
}

const manualGroups: ToolGroup[] = [
	{
		label: "Banks & E-Wallets",
		tools: [
			{
				name: "Savings calculator",
				href: "/tools/savings-interest-calculator/",
				description: "See what your savings earn in MariBank, Maya and GCash GSave partner banks after the 20% tax. Every rate shows its date and source.",
				badge: "S",
				icon: assets.tools.savingsCalculator.icon,
			},
		],
	},
];

/** Puts each donation tool into the group named in its config (the group is created if it is new). */
function addDonationTools(groups: ToolGroup[]): ToolGroup[] {
	const all = groups.map((g) => ({ ...g, tools: [...g.tools] }));
	for (const t of donationTools) {
		let group = all.find((g) => g.label === t.listing.group);
		if (!group) all.push((group = { label: t.listing.group, tools: [] }));
		group.tools.push({ name: t.name, href: toolPath(t), description: t.listing.description, badge: t.listing.badge, icon: t.listing.icon });
	}
	return all;
}

export const toolGroups: ToolGroup[] = addDonationTools(manualGroups);

/** Every tool in one flat list, in /tools/ order (used by the navigation menu). */
export const allTools: Tool[] = toolGroups.flatMap((g) => g.tools);

/** The tool whose page lives at `href` (used by ToolLayout). Throws at build time if a tool page has no entry above. */
export function getTool(href: string): Tool {
	const tool = allTools.find((t) => t.href === href);
	if (!tool) throw new Error(`No tool with href "${href}" in src/data/tools.ts. Add it there first.`);
	return tool;
}
