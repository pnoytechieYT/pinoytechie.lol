/**
 * Browser-side logic shared by every donate-to-download tool (the donate window and the thank-you page).
 * The server side is the Cloudflare Worker in /worker.
 */
import { safeSession } from "@/lib/safe-storage";

/** sessionStorage keys of one tool, so two tools never mix their codes or links. */
export const donationKeys = (slug: string) => ({ code: `donation:${slug}:code`, token: `donation:${slug}:token` });

/** Look-alike letters (I, L, O, 0, 1) are left out so the code is easy to read and type. */
const CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

/** A short code like "JF-K7M2QX" the visitor pastes into the Ko-fi message. Kept for the tab session. */
export function getDonationCode(slug: string, prefix: string): string {
	const key = donationKeys(slug).code;
	let code = safeSession.get(key) ?? "";
	if (!code) {
		const r = crypto.getRandomValues(new Uint8Array(6));
		code = `${prefix}-` + Array.from(r, (n) => CODE_ALPHABET[n % CODE_ALPHABET.length]).join("");
		safeSession.set(key, code);
	}
	return code;
}

interface ClaimInput {
	api: string;
	/** the tool's slug (the worker's product id) */
	product: string;
	thanksPath: string;
	code: string;
	email?: string;
}

/**
 * One question to the server: has this donation arrived?
 * Returns "ready" (the download page is opening), "pending" (not found yet) or an error message.
 */
export async function claimDonation({ api, product, thanksPath, code, email }: ClaimInput): Promise<string> {
	const res = await fetch(`${api}/api/claim`, {
		method: "POST",
		credentials: "include",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify(email ? { product, code, email } : { product, code }),
	});
	const data = await res.json().catch(() => ({}));
	if (res.ok && data.status === "ready") {
		// The token goes in the #hash: it is never sent to a server or in a referrer.
		location.href = `${thanksPath}#t=${encodeURIComponent(data.token)}`;
		return "ready";
	}
	if (!res.ok) return data.message ?? "Something went wrong. Please try again.";
	return "pending";
}

/** mm:ss for the download countdown. */
export function formatCountdown(ms: number): string {
	const s = Math.max(0, Math.ceil(ms / 1000));
	return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}
