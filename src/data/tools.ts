/**
 * The tools section (/tools/). Same idea as the guide categories: tools are grouped, the groups show in the
 * "Tools" dropdown in the navigation and on the /tools/ page.
 *
 * To add a tool: create its page in src/pages/tools/, then add one entry to a group below
 * (or add a new group). Nothing else needs editing.
 */
import { assets } from "./assets";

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

export const toolGroups: ToolGroup[] = [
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
	{
		label: "Piso WiFi",
		tools: [
			{
				name: "JuanFi Portal",
				href: "/tools/juanfi-portal/",
				description: "See the ClayVibe, VoltCore and NeonVerse JuanFi portals, follow the ESP8266 wireless setup videos, then download with a Ko-fi donation of any amount.",
				badge: "J",
				icon: assets.tools.juanfiPortal.icon,
			},
		],
	},
];

/** The tool whose page lives at `href` (used by ToolLayout). Throws at build time if a tool page has no entry above. */
export function getTool(href: string): Tool {
	const tool = toolGroups.flatMap((g) => g.tools).find((t) => t.href === href);
	if (!tool) throw new Error(`No tool with href "${href}" in src/data/tools.ts. Add it there first.`);
	return tool;
}
