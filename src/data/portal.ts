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
