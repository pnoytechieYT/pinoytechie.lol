/**
 * Pinoy Techie donate-to-download API (Cloudflare Worker). One worker serves many files ("products").
 *
 *   POST /kofi-webhook   Ko-fi tells us a donation arrived (checked with the verification token)
 *   POST /api/claim      donor gives product + email / code -> one-time token + device cookie
 *   GET  /api/session    token + cookie -> file password and expiry
 *   GET  /api/download   token + cookie -> streams the file (the real file URL never reaches the browser)
 *
 * Products are listed in wrangler.toml `PRODUCTS` (id -> code prefix, file, download name). A donor's code looks
 * like "<prefix>-XXXXXX", and that prefix tells us which product a Ko-fi donation is for.
 *
 * Storage: one Durable Object ("STORE").
 * Secrets (wrangler secret put): KOFI_TOKEN, HASH_SALT, then per product ZIP_PASSWORD_<ID> (id in capitals, "-" as "_",
 * e.g. ZIP_PASSWORD_JUANFI_PORTAL; the old shared ZIP_PASSWORD still works as the fallback) and optional FILE_AUTH_<ID> / FILE_AUTH.
 */
import { DurableObject } from "cloudflare:workers";

/**
 * Storage. Cloudflare KV is "eventually consistent": a key that was read as "not found" stays "not found" in that
 * location for 60 seconds or more, even after it is written. Our page asks about the donation every few seconds, so KV
 * would hide a fresh donation. A Durable Object (one small SQLite table) is read-after-write consistent, so a donation is
 * visible the moment Ko-fi's notice has been saved.
 */
export class Store extends DurableObject {
	constructor(ctx, env) {
		super(ctx, env);
		this.sql = ctx.storage.sql;
		this.sql.exec("CREATE TABLE IF NOT EXISTS kv (k TEXT PRIMARY KEY, v TEXT NOT NULL, exp INTEGER NOT NULL)");
	}
	get(key) {
		const rows = this.sql.exec("SELECT v FROM kv WHERE k = ? AND exp > ?", key, Date.now()).toArray();
		return rows.length ? rows[0].v : null;
	}
	put(key, value, ttlSeconds) {
		const now = Date.now();
		this.sql.exec("INSERT OR REPLACE INTO kv (k, v, exp) VALUES (?, ?, ?)", key, value, now + ttlSeconds * 1000);
		this.sql.exec("DELETE FROM kv WHERE exp <= ?", now);
	}
	delete(key) {
		this.sql.exec("DELETE FROM kv WHERE k = ?", key);
	}
}
/** Same shape as a KV namespace, so the code below reads the same. */
const store = (env) => {
	const s = env.STORE.get(env.STORE.idFromName("main"));
	return { get: (k) => s.get(k), put: (k, v, o) => s.put(k, v, o?.expirationTtl ?? 86400), delete: (k) => s.delete(k) };
};

const TOKEN_TTL = 30 * 60; // seconds a download link lives
const DONATION_TTL = 24 * 60 * 60; // seconds a donation can be claimed
const MAX_CLAIMS = 5; // new links per donation
const MAX_DOWNLOADS = 5; // downloads per link
const DEFAULT_PRODUCT = "juanfi-portal"; // what an older page that sends no product means
const enc = new TextEncoder();

/** The products this worker can hand out, from wrangler.toml. Falls back to the original single JuanFi product. */
function getProducts(env) {
	if (env.PRODUCTS) {
		try {
			return JSON.parse(env.PRODUCTS);
		} catch {
			console.log("PRODUCTS in wrangler.toml is not valid JSON");
		}
	}
	return { [DEFAULT_PRODUCT]: { prefix: "JF", fileUrl: env.FILE_URL, r2Key: env.FILE_NAME, downloadName: "JuanFi-Portal.zip" } };
}
const secretName = (id) => id.toUpperCase().replace(/[^A-Z0-9]/g, "_");
const passwordFor = (env, id) => env[`ZIP_PASSWORD_${secretName(id)}`] ?? env.ZIP_PASSWORD;
const fileAuthFor = (env, id) => env[`FILE_AUTH_${secretName(id)}`] ?? env.FILE_AUTH;
/** One cookie per product, so claiming a second product does not cancel the link of the first. */
const cookieName = (id) => `__Host-bind-${id}`;
const codePattern = (prefixes) => new RegExp(`(?:${prefixes.join("|")})-[A-Z0-9]{6}`);

const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
const sha256 = async (text) => new Uint8Array(await crypto.subtle.digest("SHA-256", enc.encode(text)));
const hash = async (env, text) => hex(await sha256(`${env.HASH_SALT}:${text}`));
const rand = (n = 32) => btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(n)))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");

async function safeEqual(a, b) {
	if (typeof a !== "string" || typeof b !== "string") return false;
	const [x, y] = await Promise.all([sha256(a), sha256(b)]);
	let d = 0;
	for (let i = 0; i < x.length; i++) d |= x[i] ^ y[i];
	return d === 0;
}

const getJson = async (env, key) => {
	const raw = await store(env).get(key);
	return raw ? JSON.parse(raw) : null;
};
const putJson = (env, key, value, ttl) => store(env).put(key, JSON.stringify(value), { expirationTtl: Math.max(60, Math.ceil(ttl)) });

function cors(req, env) {
	const h = { Vary: "Origin" };
	if (req.headers.get("Origin") === env.ALLOWED_ORIGIN) {
		h["Access-Control-Allow-Origin"] = env.ALLOWED_ORIGIN;
		h["Access-Control-Allow-Credentials"] = "true";
		h["Access-Control-Allow-Headers"] = "Content-Type";
		h["Access-Control-Allow-Methods"] = "GET, POST, OPTIONS";
		h["Access-Control-Max-Age"] = "86400"; // the browser asks permission once a day, not before every poll
	}
	return h;
}
const json = (req, env, body, status = 200, extra = {}) =>
	new Response(JSON.stringify(body), {
		status,
		headers: { "Content-Type": "application/json", "Cache-Control": "no-store", "X-Robots-Tag": "noindex", ...cors(req, env), ...extra },
	});

function readCookie(req, name) {
	const m = (req.headers.get("Cookie") ?? "").match(new RegExp(`(?:^|;\\s*)${name}=([^;]+)`));
	return m ? m[1] : null;
}

/** A token is valid only with the cookie that was set when it was issued (same browser) and before it expires. */
async function getSession(req, env, token) {
	if (!token || token.length > 80) return null;
	const t = await getJson(env, `t:${token}`);
	if (!t || t.exp < Date.now()) return null;
	const bind = readCookie(req, cookieName(t.product ?? DEFAULT_PRODUCT));
	if (!bind || !(await safeEqual(await hash(env, bind), t.bindHash))) return null;
	return t;
}

async function webhook(req, env) {
	let data;
	try {
		data = JSON.parse((await req.formData()).get("data"));
	} catch {
		return new Response("bad request", { status: 400 });
	}
	if (!(await safeEqual(data.verification_token, env.KOFI_TOKEN))) {
		console.log("kofi webhook: wrong verification token");
		return new Response("unauthorized", { status: 401 });
	}

	// Ko-fi retries until it gets a 200, so every valid call below ends in 200, and repeats are ignored.
	const id = data.message_id;
	if (!id || data.type === "Subscription" && !data.is_first_subscription_payment) return new Response("ok");
	if (await store(env).get(`seen:${id}`)) {
		console.log(`kofi webhook: message_id ${id} already seen, ignored`);
		return new Response("ok");
	}
	await store(env).put(`seen:${id}`, "1", { expirationTtl: DONATION_TTL });

	const record = { claims: 0, ts: Date.now() };
	await putJson(env, `d:${id}`, record, DONATION_TTL);
	if (data.email) await putJson(env, `e:${await hash(env, String(data.email).trim().toLowerCase())}`, id, DONATION_TTL);
	const products = getProducts(env);
	const code = String(data.message ?? "").toUpperCase().match(codePattern(Object.values(products).map((p) => p.prefix)))?.[0];
	if (code) {
		// The prefix of the code says which product this donation is for.
		const productId = Object.keys(products).find((k) => code.startsWith(`${products[k].prefix}-`));
		await putJson(env, `d:${id}`, { ...record, product: productId }, DONATION_TTL);
		await putJson(env, `c:${code}`, id, DONATION_TTL);
	}
	console.log(`kofi webhook: saved ${id}, type ${data.type}, code in message: ${code ?? "none"}, email: ${data.email ? "yes" : "no"}`);
	return new Response("ok");
}

async function claim(req, env) {
	let body;
	try {
		body = await req.json();
	} catch {
		return json(req, env, { error: "bad", message: "Bad request." }, 400);
	}
	const productId = String(body.product ?? DEFAULT_PRODUCT);
	const product = getProducts(env)[productId];
	if (!product) return json(req, env, { error: "bad", message: "Unknown download." }, 400);
	const email = String(body.email ?? "").trim().toLowerCase();
	const code = String(body.code ?? "").trim().toUpperCase();
	let id = null;
	// The code is random and secret, so checking it needs no limit (the page asks every few seconds).
	if (new RegExp(`^${product.prefix}-[A-Z0-9]{6}$`).test(code)) id = await getJson(env, `c:${code}`);
	if (!id && /^\S+@\S+\.\S+$/.test(email)) {
		// Emails are guessable, so email tries are limited per IP.
		const rlKey = `rl:${await hash(env, req.headers.get("CF-Connecting-IP") ?? "unknown")}`;
		const hits = Number(await store(env).get(rlKey)) || 0;
		if (hits >= 10) return json(req, env, { error: "rate", message: "Too many tries. Please wait a few minutes." }, 429);
		await store(env).put(rlKey, String(hits + 1), { expirationTtl: 600 });
		id = await getJson(env, `e:${await hash(env, email)}`);
	}
	if (!id) return json(req, env, { status: "pending" });
	console.log(`claim: donation ${id} found`);

	const rec = await getJson(env, `d:${id}`);
	if (!rec) return json(req, env, { status: "pending" });
	// A donation is for one product. A donation found by email only (no code) is tied to the first product it is claimed for.
	if (rec.product && rec.product !== productId) return json(req, env, { error: "other", message: "This donation is for a different download." }, 403);
	rec.product = productId;
	if (rec.claims >= MAX_CLAIMS) return json(req, env, { error: "used", message: "This donation already got its download links." }, 403);

	// A new link replaces the previous one for the same donation.
	if (rec.lastToken) await store(env).delete(`t:${rec.lastToken}`);
	const token = rand();
	const bind = rand();
	const exp = Date.now() + TOKEN_TTL * 1000;
	await putJson(env, `t:${token}`, { product: productId, bindHash: await hash(env, bind), downloads: 0, exp }, TOKEN_TTL);
	rec.claims += 1;
	rec.lastToken = token;
	await putJson(env, `d:${id}`, rec, DONATION_TTL);

	return json(req, env, { status: "ready", token }, 200, {
		"Set-Cookie": `${cookieName(productId)}=${bind}; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=${TOKEN_TTL}`,
	});
}

async function session(req, env, url) {
	const t = await getSession(req, env, url.searchParams.get("token"));
	if (!t) return json(req, env, { error: "invalid" }, 401);
	// expiresIn lets the page count down from the server clock, so a wrong phone clock does not matter.
	return json(req, env, { password: passwordFor(env, t.product ?? DEFAULT_PRODUCT), expiresAt: t.exp, expiresIn: Math.max(0, Math.round((t.exp - Date.now()) / 1000)), ttl: TOKEN_TTL });
}

async function download(req, env, url) {
	const token = url.searchParams.get("token");
	const t = await getSession(req, env, token);
	const fail = (msg, status) => new Response(msg, { status, headers: { "Cache-Control": "no-store", "X-Robots-Tag": "noindex" } });
	if (!t) return fail("This download link is not valid anymore.", 401);
	if (t.downloads >= MAX_DOWNLOADS) return fail("This link has reached its download limit.", 403);

	const productId = t.product ?? DEFAULT_PRODUCT;
	const product = getProducts(env)[productId];
	if (!product) return fail("File not found.", 404);

	let body, size;
	if (env.FILES && product.r2Key) {
		const obj = await env.FILES.get(product.r2Key);
		if (!obj) return fail("File not found.", 404);
		body = obj.body;
		size = obj.size;
	} else {
		const auth = fileAuthFor(env, productId);
		const up = await fetch(product.fileUrl, { headers: auth ? { Authorization: auth, "User-Agent": "pinoytechie-downloads" } : { "User-Agent": "pinoytechie-downloads" } });
		if (!up.ok) return fail("File is not available right now.", 502);
		if ((up.headers.get("Content-Type") ?? "").includes("text/html")) return fail("File is not available right now.", 502);
		body = up.body;
		size = up.headers.get("Content-Length");
	}

	t.downloads += 1;
	await putJson(env, `t:${token}`, t, (t.exp - Date.now()) / 1000);
	const headers = {
		"Content-Type": "application/zip",
		"Content-Disposition": `attachment; filename="${product.downloadName ?? `${productId}.zip`}"`,
		"Cache-Control": "no-store",
		"X-Robots-Tag": "noindex",
	};
	if (size) headers["Content-Length"] = String(size);
	return new Response(body, { headers });
}

export default {
	async fetch(req, env) {
		const url = new URL(req.url);
		if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors(req, env) });
		if (req.method === "POST" && url.pathname === "/kofi-webhook") return webhook(req, env);
		if (req.method === "POST" && url.pathname === "/api/claim") return claim(req, env);
		if (req.method === "GET" && url.pathname === "/api/session") return session(req, env, url);
		if (req.method === "GET" && url.pathname === "/api/download") return download(req, env, url);
		return new Response("Not found", { status: 404 });
	},
};
