/**
 * Which guide component fills the left side of each donation tool page.
 * The key is the tool's `slug` (src/data/donations/). Add a line when you add a tool.
 */
import JuanfiPortalDonationGuide from "./juanfi-portal/JuanfiPortalDonationGuide.astro";
import GrabvidDonationGuide from "./grabvid/GrabvidDonationGuide.astro";

export const donationGuides: Record<string, typeof JuanfiPortalDonationGuide> = {
	"juanfi-portal": JuanfiPortalDonationGuide,
	"grabvid": GrabvidDonationGuide,
};
