/**
 * GrabVid: its donation settings and the content of its guide page.
 * Page: /tools/grabvid/ (generated from this file, see src/pages/tools/[slug]/).
 * Worker product id and code prefix ("GV-") must match worker/wrangler.toml `PRODUCTS`.
 */
import { assets } from "../assets";
import type { DonationTool } from "./donation-tool";

/** The short feature list on the guide page. Keep each line to one sentence. */
export const grabvidFeatures: { title: string; text: string }[] = [
	{ title: "5 sites, 1 app", text: "TikTok, Instagram, Facebook, X and YouTube. The optional Auto tab sorts pasted links by site for you." },
	{ title: "Paste or drop", text: "Paste with Ctrl+V anywhere, drop links or a .txt file on the window, or let it watch the clipboard." },
	{ title: "Batch download", text: "Submit a whole list with Ctrl+Enter. Every batch is saved in History, and you can import or export it as a .txt." },
	{ title: "Fast and resumable", text: "Files are split into parts over several connections and continue after a stop. It also works with IDM if you have it." },
	{ title: "Downloads panel", text: "Ongoing, Completed and Failed tabs with thumbnails, plus Open and Show in folder buttons." },
	{ title: "Tidy files", text: "Videos and sound-only files go to Video and Music folders, with names like title-letters, date and a short code." },
];

export const grabvidSteps: { title: string; text: string }[] = [
	{ title: "Add links", text: "Paste them, or drag links or a .txt file anywhere onto the window." },
	{ title: "Submit", text: "Press Submit (or Ctrl+Enter). The batch is sent to the download manager." },
	{ title: "Open the file", text: "Watch the progress in Downloads, then press Open or Show in folder." },
];

export const grabvidDonation: DonationTool = {
	slug: "grabvid",
	prefix: "GV",
	name: "GrabVid",
	fileKind: "ZIP",
	listing: {
		group: "Video Tools",
		description: "A Windows app that downloads videos from TikTok, Instagram, Facebook, X and YouTube in batches. See the features, then download with a Ko-fi donation of any amount.",
		badge: "G",
		icon: assets.tools.grabvid.icon,
	},
	page: {
		title: "GrabVid: Video Downloader for Windows",
		heading: "GrabVid",
		description: "GrabVid is a Windows app for downloading videos from TikTok, Instagram, Facebook, X and YouTube in batches. See its features and get it with a Ko-fi download.",
		lead: "Batch video downloads from TikTok, Instagram, Facebook, X and YouTube, in one Windows app.",
	},
	toc: [
		{ id: "features", label: "Features", depth: 2 },
		{ id: "how", label: "How it works", depth: 2 },
		{ id: "notes", label: "Good to know", depth: 2 },
	],
	getCard: {
		title: "Get GrabVid",
		text: "Donate on Ko-fi with your code in the message. Your download page then opens by itself with the file and its ZIP password.",
	},
};
