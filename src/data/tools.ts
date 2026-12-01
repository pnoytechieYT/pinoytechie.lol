/**
 * The tools section (/tools/). Same idea as the guide categories: tools are grouped, the groups show in the
 * "Tools" dropdown in the navigation and on the /tools/ page.
 *
 * To add a tool: create its page in src/pages/tools/, then add one entry to a group below
 * (or add a new group). Nothing else needs editing.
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

/** The tool whose page lives at `href` (used by ToolLayout). Throws at build time if a tool page has no entry above. */
export function getTool(href: string): Tool {
	const tool = toolGroups.flatMap((g) => g.tools).find((t) => t.href === href);
	if (!tool) throw new Error(`No tool with href "${href}" in src/data/tools.ts. Add it there first.`);
	return tool;
}
