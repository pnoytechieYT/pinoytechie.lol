/**
 * All "donate to download" tools. To add one: create `<slug>-donation.ts` next to this file (copy
 * juanfi-portal-donation.ts), add it to the list below, add its guide in
 * src/components/tools/donation/guides.ts, and add its product to worker/wrangler.toml.
 * Its page, thank-you page, /tools/ card and sitemap entry are generated from the config.
 */
import type { DonationTool } from "./donation-tool";
import { juanfiPortalDonation } from "./juanfi-portal-donation";
import { grabvidDonation } from "./grabvid-donation";

export { donationSettings, toolPath, thanksPath } from "./donation-tool";
export type { DonationTool } from "./donation-tool";

export const donationTools: DonationTool[] = [juanfiPortalDonation, grabvidDonation];

export function getDonationTool(slug: string): DonationTool {
	const tool = donationTools.find((t) => t.slug === slug);
	if (!tool) throw new Error(`No donation tool "${slug}" in src/data/donations/index.ts`);
	return tool;
}
