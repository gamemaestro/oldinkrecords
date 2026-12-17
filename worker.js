// Old Ink Records: static site plus an in-house email list.
// POST /subscribe stores the address in Jacks's own Google Sheet (via Apps Script).
// Secrets (Cloudflare dashboard, type Secret): SHEET_URL, SHEET_TOKEN.
const EMAIL = /^[^\s@]{1,64}@[^\s@]{1,253}\.[^\s@]{2,}$/;

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    // artofrecordkeeping.com: the show's own landing page; every other path is served from the site.
    // Show domains (Dec 14, 2026): every path 301s to the show on oldinkrecords.com.
    // /prologue and /ep-N go to that episode; /keepers goes to the kit; anything else to the show page.
    // The old landing page (rk-landing.html) is kept in the repo but no longer served here.
    const host = url.hostname.replace(/^www\./, "");
    if (SHOW_DOMAINS.includes(host)) {
      const p = url.pathname.replace(/\/+$/, "");
      let to = "/shows/art-of-record-keeping/";
      if (/^\/(prologue|ep-\d{1,2})$/.test(p)) to = "/shows/art-of-record-keeping" + p;
      else if (p === "/keepers") to = "/keepers";
      return Response.redirect("https://oldinkrecords.com" + to + url.search, 301);
    }
    // Moved pages: permanent redirects (Dec 14, 2026). Add a line per old path; folder moves use MOVED_PREFIXES.
    const moved = redirectFor(url.pathname);
    if (moved) return Response.redirect(new URL(moved + url.search, url.origin).toString(), 301);
    if (url.pathname === "/ai-policy" || url.pathname === "/ai-policy/") {
      return Response.redirect(new URL("/creation-policy", url.origin).toString(), 301);
    }
    if (url.pathname === "/subscribe") {
      if (request.method !== "POST") return Response.redirect(new URL("/#letters", url.origin).toString(), 303);
      try { return await subscribe(request, env, url); }
      catch { return Response.redirect(new URL("/subscribe-error", url.origin).toString(), 303); }
    }
    // Episodes not yet released have no page: send visitors to the show page instead of a 404 (temporary redirect).
    if (/^\/shows\/art-of-record-keeping\/ep-\d+\/?$/.test(url.pathname)) {
      const res = await env.ASSETS.fetch(request);
      if (res.status === 404) return Response.redirect(new URL("/shows/art-of-record-keeping/", url.origin).toString(), 302);
      return res;
    }
    return env.ASSETS.fetch(request);
  },
};

const SHOW_DOMAINS = ["artofrecordkeeping.com", "theartofrecordkeeping.com"];

// Exact old path -> new path.
const MOVED = {
  "/the-art-of-record-keeping": "/shows/art-of-record-keeping/",
  "/the-art-of-record-keeping/": "/shows/art-of-record-keeping/",
  "/rk-landing": "/shows/art-of-record-keeping/",
  "/shows": "/productions",
  "/shows/": "/productions",
  // Dec 15, 2026: season cut from 14 Parts to 7; old Part pages point to the Part that now holds them.
  "/shows/art-of-record-keeping/ep-8": "/shows/art-of-record-keeping/ep-4",
  "/shows/art-of-record-keeping/ep-9": "/shows/art-of-record-keeping/ep-4",
  "/shows/art-of-record-keeping/ep-10": "/shows/art-of-record-keeping/ep-5",
  "/shows/art-of-record-keeping/ep-11": "/shows/art-of-record-keeping/ep-5",
  "/shows/art-of-record-keeping/ep-12": "/shows/art-of-record-keeping/ep-6",
  "/shows/art-of-record-keeping/ep-13": "/shows/art-of-record-keeping/ep-7",
  "/shows/art-of-record-keeping/ep-14": "/shows/art-of-record-keeping/ep-7",
};
// Old folder -> new folder; everything under it keeps its path.
const MOVED_PREFIXES = [
  ["/art-of-record-keeping", "/shows/art-of-record-keeping"],
];
function redirectFor(path) {
  if (MOVED[path]) return MOVED[path];
  for (const [from, to] of MOVED_PREFIXES) {
    if (path === from) return to + "/";
    if (path.startsWith(from + "/")) return to + path.slice(from.length);
  }
  return null;
}

async function subscribe(request, env, url) {
  const done = (path) => Response.redirect(new URL(path, url.origin).toString(), 303);
  const fail = (code) => done("/subscribe-error?r=" + code);
  let form;
  try { form = await request.formData(); } catch { return fail("form"); }
  if ((form.get("website") || "").toString().trim() !== "") return done("/subscribed"); // bot trap
  const email = (form.get("email") || "").toString().trim().toLowerCase();
  const source = (form.get("source") || "site").toString().slice(0, 40);
  if (!EMAIL.test(email) || email.length > 254) return fail("email");
  if (!env.SHEET_URL) return fail("no-url");
  if (!env.SHEET_TOKEN) return fail("no-token");
  let res, text;
  try {
    // Apps Script answers a POST with a 302 to script.googleusercontent.com; follow it by hand
    // so an error code can say which hop failed (google-403 = script.google.com, echo-403 = the redirect).
    res = await fetch(env.SHEET_URL.trim(), {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded", "user-agent": "OldInkRecords-Signup/1.0" },
      body: new URLSearchParams({ token: env.SHEET_TOKEN.trim(), email, source }).toString(),
      redirect: "manual",
    });
    let hop = "google";
    const loc = res.headers.get("location");
    if (res.status >= 300 && res.status < 400 && loc) {
      hop = "echo";
      res = await fetch(loc, { method: "GET", headers: { "user-agent": "OldInkRecords-Signup/1.0" }, redirect: "follow" });
    }
    text = await res.text();
    if (/<html/i.test(text) && !text.includes('"ok"')) {
      const signin = /accounts\.google\.com|ServiceLogin/i.test(text) ? "-signin" : "";
      return fail(hop + "-" + res.status + signin);
    }
  } catch { return fail("network"); }
  if (text.includes('"ok":true')) {
    const next = (form.get("next") || "").toString();
    return done(["/thank-you-solarpunk-bc96e9fad332", "/keepers-sample-4d2a"].includes(next) ? next : "/subscribed");
  }
  if (text.includes('unauthorized')) return fail("token");
  if (text.includes('"ok":false')) return fail("rejected");
  if (/<html/i.test(text)) return fail("google-" + res.status);
  return fail("status-" + res.status);
}
