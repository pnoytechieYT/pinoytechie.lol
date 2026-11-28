import rss from "@astrojs/rss";
import type { APIContext } from "astro";
import { getPosts } from "@/lib/posts";
import { siteData } from "@/data/site";

export async function GET(context: APIContext) {
	const posts = getPosts();
	return rss({
		title: `${siteData.name} | Guides`,
		description: "Plain-language guides to MariBank, GCash, Maya, digital banks and internet providers in the Philippines from Pinoy Techie.",
		site: context.site!,
		xmlns: { atom: "http://www.w3.org/2005/Atom" },
		// atom:link rel="self" and lastBuildDate are what feed validators and readers expect. The date is the newest guide, not the build time.
		customData: `<language>en-ph</language>${posts[0] ? `<lastBuildDate>${posts[0].updatedDate.toUTCString()}</lastBuildDate>` : ""}<atom:link href="${new URL("/rss.xml", context.site!).href}" rel="self" type="application/rss+xml"/>`,
		items: posts.map((post) => ({
			title: post.meta.title,
			description: post.meta.description,
			pubDate: post.pubDate,
			link: `/blog/${post.slug}/`,
			categories: post.tags,
		})),
	});
}
