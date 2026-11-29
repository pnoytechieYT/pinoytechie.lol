/**
 * JuanFi Portal API (Cloudflare Worker).
 *
 *   POST /kofi-webhook   Ko-fi tells us a donation arrived (checked with the verification token)
 *   POST /api/claim      donor gives email / code -> one-time token + device cookie
 *   GET  /api/session    token + cookie -> ZIP password and expiry
 *   GET  /api/download   token + cookie -> streams the ZIP (the real file URL never reaches the browser)
 *
 * Secrets (wrangler secret put): KOFI_TOKEN, ZIP_PASSWORD, HASH_SALT, optional FILE_AUTH.
 */
const TOKEN_TTL = 30 * 60; // seconds a download link lives
const DONATION_TTL = 24 * 60 * 60; // seconds a donation can be claimed
const MAX_CLAIMS = 3; // new links per donation
const MAX_DOWNLOADS = 2; // downloads per link
const COOKIE = "__Host-jf_bind";
const enc = new TextEncoder();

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
	const raw = await env.PORTAL_KV.get(key);
	return raw ? JSON.parse(raw) : null;
};
const putJson = (env, key, value, ttl) => env.PORTAL_KV.put(key, JSON.stringify(value), { expirationTtl: Math.max(60, Math.ceil(ttl)) });

function cors(req, env) {
	const h = { Vary: "Origin" };
	if (req.headers.get("Origin") === env.ALLOWED_ORIGIN) {
		h["Access-Control-Allow-Origin"] = env.ALLOWED_ORIGIN;
		h["Access-Control-Allow-Credentials"] = "true";
		h["Access-Control-Allow-Headers"] = "Content-Type";
		h["Access-Control-Allow-Methods"] = "GET, POST, OPTIONS";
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
	const bind = readCookie(req, COOKIE);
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
	if (!(await safeEqual(data.verification_token, env.KOFI_TOKEN))) return new Response("unauthorized", { status: 401 });

	// Ko-fi retries until it gets a 200, so every valid call below ends in 200, and repeats are ignored.
	const id = data.message_id;
	if (!id || data.type === "Subscription" && !data.is_first_subscription_payment) return new Response("ok");
	if (await env.PORTAL_KV.get(`seen:${id}`)) return new Response("ok");
	await env.PORTAL_KV.put(`seen:${id}`, "1", { expirationTtl: DONATION_TTL });

	const record = { claims: 0, ts: Date.now() };
	await putJson(env, `d:${id}`, record, DONATION_TTL);
	if (data.email) await putJson(env, `e:${await hash(env, String(data.email).trim().toLowerCase())}`, id, DONATION_TTL);
	const code = String(data.message ?? "").toUpperCase().match(/JF-[A-Z0-9]{6}/)?.[0];
	if (code) await putJson(env, `c:${code}`, id, DONATION_TTL);
	return new Response("ok");
}

async function claim(req, env) {
	let body;
	try {
		body = await req.json();
	} catch {
		return json(req, env, { error: "bad", message: "Bad request." }, 400);
	}
	const email = String(body.email ?? "").trim().toLowerCase();
	const code = String(body.code ?? "").trim().toUpperCase();
	let id = null;
	// The code is random and secret, so checking it needs no limit (the page asks every few seconds).
	if (/^JF-[A-Z0-9]{6}$/.test(code)) id = await getJson(env, `c:${code}`);
	if (!id && /^\S+@\S+\.\S+$/.test(email)) {
		// Emails are guessable, so email tries are limited per IP.
		const rlKey = `rl:${await hash(env, req.headers.get("CF-Connecting-IP") ?? "unknown")}`;
		const hits = Number(await env.PORTAL_KV.get(rlKey)) || 0;
		if (hits >= 10) return json(req, env, { error: "rate", message: "Too many tries. Please wait a few minutes." }, 429);
		await env.PORTAL_KV.put(rlKey, String(hits + 1), { expirationTtl: 600 });
		id = await getJson(env, `e:${await hash(env, email)}`);
	}
	if (!id) return json(req, env, { status: "pending" });

	const rec = await getJson(env, `d:${id}`);
	if (!rec) return json(req, env, { status: "pending" });
	if (rec.claims >= MAX_CLAIMS) return json(req, env, { error: "used", message: "This donation already got its download links." }, 403);

	// A new link replaces the previous one for the same donation.
	if (rec.lastToken) await env.PORTAL_KV.delete(`t:${rec.lastToken}`);
	const token = rand();
	const bind = rand();
	const exp = Date.now() + TOKEN_TTL * 1000;
	await putJson(env, `t:${token}`, { bindHash: await hash(env, bind), downloads: 0, exp }, TOKEN_TTL);
	rec.claims += 1;
	rec.lastToken = token;
	await putJson(env, `d:${id}`, rec, DONATION_TTL);

	return json(req, env, { status: "ready", token }, 200, {
		"Set-Cookie": `${COOKIE}=${bind}; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=${TOKEN_TTL}`,
	});
}

async function session(req, env, url) {
	const t = await getSession(req, env, url.searchParams.get("token"));
	if (!t) return json(req, env, { error: "invalid" }, 401);
	return json(req, env, { password: env.ZIP_PASSWORD, expiresAt: t.exp });
}

async function download(req, env, url) {
	const token = url.searchParams.get("token");
	const t = await getSession(req, env, token);
	const fail = (msg, status) => new Response(msg, { status, headers: { "Cache-Control": "no-store", "X-Robots-Tag": "noindex" } });
	if (!t) return fail("This download link is not valid anymore.", 401);
	if (t.downloads >= MAX_DOWNLOADS) return fail("This link has reached its download limit.", 403);

	let body, size;
	if (env.FILES) {
		const obj = await env.FILES.get(env.FILE_NAME);
		if (!obj) return fail("File not found.", 404);
		body = obj.body;
		size = obj.size;
	} else {
		const up = await fetch(env.FILE_URL, { headers: env.FILE_AUTH ? { Authorization: env.FILE_AUTH, "User-Agent": "juanfi-portal" } : { "User-Agent": "juanfi-portal" } });
		if (!up.ok) return fail("File is not available right now.", 502);
		if ((up.headers.get("Content-Type") ?? "").includes("text/html")) return fail("File is not available right now.", 502);
		body = up.body;
		size = up.headers.get("Content-Length");
	}

	t.downloads += 1;
	await putJson(env, `t:${token}`, t, (t.exp - Date.now()) / 1000);
	const headers = {
		"Content-Type": "application/zip",
		"Content-Disposition": 'attachment; filename="JuanFi-Portal.zip"',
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
