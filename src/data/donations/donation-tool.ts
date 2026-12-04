/**
 * The shape of one "donate to download" tool (a file the visitor gets after a Ko-fi donation).
 * Each tool has ONE config file in this folder, named `<slug>-donation.ts`, registered in ./index.ts.
 * Everything generic (page layout, "Get" card, donate window, thank-you page, browser logic, worker API)
 * is shared, so a new tool is: 1 config file + 1 guide component + 1 line in worker/wrangler.toml.
 */
import type { TocItem } from "@/lib/toc";

export interface DonationTool {
	/** Page address /tools/<slug>/ and the product id in worker/wrangler.toml `PRODUCTS`. Lowercase and hyphens. */
	slug: string;
	/** Start of the donor's code, 2-4 capital letters, e.g. "JF" gives "JF-K7M2QX". Same as `prefix` in the worker. Unique per tool. */
	prefix: string;
	/** Name of the tool, used in titles, buttons and the thank-you page. */
	name: string;
	/** How the downloaded file is described on the thank-you button, e.g. "ZIP". */
	fileKind: string;
	/** How the tool appears on /tools/ (and in the navigation menu, where all tools are one flat list). */
	listing: {
		/** Group heading on the /tools/ page only (created if it does not exist yet). */
		group: string;
		description: string;
		/** 1-2 characters shown when there is no icon. */
		badge: string;
		/** Image path from src/data/assets.ts */
		icon: string;
	};
	/** Page header and search engine text of the tool page. */
	page: { title: string; heading: string; description: string; lead: string; /** optional, shown as "Last updated ..." at the end of the guide */ updated?: string };
	/** Items of the "On this page" box, in page order. */
	toc: TocItem[];
	/** Text of the "Get" card next to the guide. */
	getCard: { title: string; text: string };
}

/** Settings shared by every donation tool. */
export const donationSettings = {
	/**
	 * The Cloudflare Worker in /worker. It must be a subdomain of pinoytechie.lol so the browser treats it as
	 * the same site and sends its cookie. The download link itself lives only in the Worker, never in this site.
	 */
	api: "https://api.pinoytechie.lol",
	contactPath: "/contact/",
};

export const toolPath = (t: Pick<DonationTool, "slug">) => `/tools/${t.slug}/`;
export const thanksPath = (t: Pick<DonationTool, "slug">) => `/tools/${t.slug}/thanks/`;
