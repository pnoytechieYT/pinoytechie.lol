/**
 * JuanFi Portal: donate-to-download settings.
 * `api` is the Cloudflare Worker in /worker (it must be a subdomain of pinoytechie.lol so the
 * browser treats it as the same site and sends its cookie). The download link itself lives only
 * in the Worker, never in this site.
 */
export const portal = {
	api: "https://api.pinoytechie.lol",
	videoId: "dWhcjODUHdk",
	videoSi: "x3uoj9RXuyPu40SI",
	thanksPath: "/tools/juanfi-portal/thanks/",
	contactPath: "/contact/",
};

/** The portal designs shown on the guide page. Screenshots live in /public/juanfi-portal/ (`<id>-home.webp` and `<id>-status.webp`). */
export interface PortalDesign {
	id: string;
	name: string;
	/** one line under the name */
	tagline: string;
	/** a few words about the look */
	look: string[];
	/** background tone behind the phone screenshots (a colour from global.css) */
	tone: "bg-salmon" | "bg-sun-soft" | "bg-lilac";
}

export const portalDesigns: PortalDesign[] = [
	{
		id: "clayvibe",
		name: "ClayVibe",
		tagline: "Warm clay and amber on a dark brown background. Soft, rounded buttons with a gamer banner on top.",
		look: ["Clay & amber", "Dark theme", "Soft buttons"],
		tone: "bg-salmon",
	},
	{
		id: "voltcore",
		name: "VoltCore",
		tagline: "Electric yellow on near-black. Sharp, high-contrast text and flat buttons that are easy to read at a glance.",
		look: ["Black & yellow", "High contrast", "Flat buttons"],
		tone: "bg-sun-soft",
	},
	{
		id: "neonverse",
		name: "NeonVerse",
		tagline: "Deep navy with magenta, purple and cyan neon. A glowing pink timer and a gradient Insert Coin button.",
		look: ["Magenta & cyan", "Neon glow", "Gradient button"],
		tone: "bg-lilac",
	},
];

/** ESP8266 wireless-based setup videos (diagram by Pinoy Techie). Shown small, click to play. */
export interface Tutorial {
	part: number;
	id: string;
	/** exact YouTube title (used for the player and its label) */
	title: string;
	/** short name shown under the video */
	short: string;
}

export const tutorials: Tutorial[] = [
	{ part: 1, id: "dWhcjODUHdk", short: "Requirements", title: "PART 1: REQUIREMENTS - JUANFI WIRELESS BASED ESP8266 NODEMCU" },
	{ part: 2, id: "6O-9HMQFQkc", short: "hAP lite setup", title: "PART 2: HAPLITE SETUP - JUANFI WIRELESS BASED ESP8266 NODEMCU" },
	{ part: 3, id: "Wh0YBwf1mDY", short: "ESP8266 flashing & JuanFi setup", title: "PART 3: ESP8266 FLASHING & JUANFI SETUP - JUANFI WIRELESS BASED ESP8266 NODEMCU" },
	{ part: 4, id: "usg1cUu8TQU", short: "Binding & portal upload", title: "PART 4: ESP8266 BINDING & PORTAL UPLOAD - JUANFI WIRELESS BASED ESP8266 NODEMCU" },
	{ part: 5, id: "r8jBMaq83Uc", short: "Connecting pins into the baseboard", title: "PART 5: CONNECTING PINS INTO BASEBOARD - JUANFI WIRELESS BASED ESP8266 NODEMCU" },
	{ part: 6, id: "7g48a5lWmI4", short: "Comfast EW series", title: "JUANFI PISO WIFI SYSTEM USING COMFAST EW SERIES" },
];

/** The official JuanFi project (not ours). */
export const officialDocs = {
	repo: "https://github.com/ivanalayan15/JuanFi",
	website: "https://juanfi.juansystems.com",
};
