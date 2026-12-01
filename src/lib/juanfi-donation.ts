/**
 * Browser-side logic shared by the JuanFi Portal page (donate window) and its thank-you page.
 * The server side is the Cloudflare Worker in /worker.
 */
import { safeSession } from "@/lib/safe-storage";

/** sessionStorage keys, one place so the two pages always agree. */
export const JUANFI_KEYS = { code: "jf-code", token: "jf-token" } as const;

/** Look-alike letters (I, L, O, 0, 1) are left out so the code is easy to read and type. */
const CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

/** A short code the visitor pastes into the Ko-fi message. Kept for the tab session. */
export function getDonationCode(): string {
	let code = safeSession.get(JUANFI_KEYS.code) ?? "";
	if (!code) {
		const r = crypto.getRandomValues(new Uint8Array(6));
		code = "JF-" + Array.from(r, (n) => CODE_ALPHABET[n % CODE_ALPHABET.length]).join("");
		safeSession.set(JUANFI_KEYS.code, code);
	}
	return code;
}

/**
 * One question to the server: has this donation arrived?
 * Returns "ready" (the download page is opening), "pending" (not found yet) or an error message.
 */
export async function claimDonation(api: string, thanksPath: string, code: string, email?: string): Promise<string> {
	const res = await fetch(`${api}/api/claim`, {
		method: "POST",
		credentials: "include",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify(email ? { code, email } : { code }),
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
