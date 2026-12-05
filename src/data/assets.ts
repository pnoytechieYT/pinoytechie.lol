/**
 * Every image, icon and logo path used by the site, in ONE place.
 * Files live in /public/images/ and are grouped by purpose:
 *
 *   brand/      Pinoy Techie logo sizes and the default share image
 *   icons/      browser/PWA icons (favicon.ico and apple-touch-icon.png stay in /public root,
 *               because browsers and crawlers request them from there)
 *   logos/      third-party logos (banks, e-wallets, telcos), `<name>.png` plus `<name>-96.webp` when needed
 *   badges/     store badges (App Store, Google Play)
 *   social/     social and support stickers (Ko-fi)
 *   animations/ animated GIFs
 *   tools/<tool>/   everything that belongs to one tool (icon, screenshots)
 *
 * Naming: lowercase kebab-case, `<subject>[-variant|-size].<ext>`, no "logo" or "icon" repeated in the
 * file name when the folder already says it. To add an image: put the file in the right folder, then add
 * one line here. Components and data files import from this file and never type a path by hand.
 */

const IMG = "/images";

export const assets = {
	brand: {
		logo512: `${IMG}/brand/logo-512.png`,
		logo128: `${IMG}/brand/logo-128.png`,
		logo96: `${IMG}/brand/logo-96.webp`,
		ogDefault: `${IMG}/brand/og-default.png`,
	},
	icons: {
		favicon32: `${IMG}/icons/favicon-32.png`,
		icon192: `${IMG}/icons/icon-192.png`,
		/** Same file as brand.logo512 (it used to be stored twice). The web manifest points to it. */
		icon512: `${IMG}/brand/logo-512.png`,
	},
	logos: {
		maribank: `${IMG}/logos/maribank.png`,
		maribank96: `${IMG}/logos/maribank-96.webp`,
		gcash: `${IMG}/logos/gcash.png`,
		maya: `${IMG}/logos/maya.png`,
		globe: `${IMG}/logos/globe.png`,
		smart: `${IMG}/logos/smart.png`,
		dito: `${IMG}/logos/dito.png`,
	},
	badges: {
		appStore: `${IMG}/badges/app-store.webp`,
		googlePlay: `${IMG}/badges/google-play.webp`,
	},
	social: {
		kofi: `${IMG}/social/kofi.webp`,
	},
	animations: {
		thankYou: `${IMG}/animations/thank-you.gif`,
		walkingHeart: `${IMG}/animations/walking-heart.gif`,
	},
	tools: {
		savingsCalculator: { icon: `${IMG}/tools/savings-calculator/icon.webp` },
		juanfiPortal: {
			icon: `${IMG}/tools/juanfi-portal/icon.webp`,
			/** Phone screenshot of a portal design: `<id>-home.webp` (not connected) or `<id>-status.webp` (connected). */
			screen: (id: string, screen: "home" | "status") => `${IMG}/tools/juanfi-portal/screens/${id}-${screen}.webp`,
		},
		grabvid: {
			icon: `${IMG}/tools/grabvid/icon.webp`,
			/** App screenshot: `main`, `drop` or `downloads`. */
			screen: (name: "main" | "drop" | "downloads") => `${IMG}/tools/grabvid/screens/${name}.webp`,
		},
	},
} as const;
