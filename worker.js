// Old Ink Records: static site plus an in-house email list.
// POST /subscribe stores the address in Jacks's own Google Sheet (via Apps Script).
// Secrets (Cloudflare dashboard, type Secret): SHEET_URL, SHEET_TOKEN.
// Keeper's Kit delivery (Dec 17, 2026): POST /stripe/webhook emails each buyer their download links via Resend.
// Secrets: STRIPE_WEBHOOK_SECRET (whsec_...), RESEND_API_KEY (re_...). Optional: KIT_PAYMENT_LINK (plink_...).
// Free Journal pages (Dec 19, 2026): POST /welcome-sample emails the Part One sample to a new homepage signup (once per address per day).
const EMAIL = /^[^\s@]{1,64}@[^\s@]{1,253}\.[^\s@]{2,}$/;

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (url.pathname === "/stripe/webhook") return stripeWebhook(request, env, ctx);
    if (url.pathname === "/welcome-sample") return welcomeSample(request, env);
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

// ---------- Keeper's Kit delivery: Stripe webhook -> Resend email ----------
const KIT = {
  page: "https://oldinkrecords.com/keepers-thank-you-7f3a",
  kit: "https://oldinkrecords.com/kit/keepers-kit-2027-8f2c.pdf",
  journal: "https://oldinkrecords.com/kit/keepers-journal-season-one-8f2c.pdf",
  guide: "https://oldinkrecords.com/kit/gathering-guide-7c4b.pdf",
};

async function stripeWebhook(request, env, ctx) {
  if (request.method !== "POST") return new Response("Method not allowed", { status: 405 });
  if (!env.STRIPE_WEBHOOK_SECRET || !env.RESEND_API_KEY) return new Response("Not configured", { status: 503 });
  const body = await request.text();
  const ok = await verifyStripe(body, request.headers.get("stripe-signature") || "", env.STRIPE_WEBHOOK_SECRET.trim());
  if (!ok) return new Response("Bad signature", { status: 400 });
  let event;
  try { event = JSON.parse(body); } catch { return new Response("Bad JSON", { status: 400 }); }
  const types = ["checkout.session.completed", "checkout.session.async_payment_succeeded"];
  if (!types.includes(event.type)) return new Response("Ignored", { status: 200 });
  const s = event.data && event.data.object || {};
  // Only the Keeper's Kit link, and only once paid (a 100%-off test checkout counts as no_payment_required).
  if (env.KIT_PAYMENT_LINK && s.payment_link !== env.KIT_PAYMENT_LINK.trim()) return new Response("Other product", { status: 200 });
  if (!["paid", "no_payment_required"].includes(s.payment_status)) return new Response("Not paid yet", { status: 200 });
  const email = ((s.customer_details && s.customer_details.email) || s.customer_email || "").trim().toLowerCase();
  if (!EMAIL.test(email)) return new Response("No email", { status: 200 });
  const name = ((s.customer_details && s.customer_details.name) || "").trim().split(/\s+/)[0] || "";
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      "authorization": "Bearer " + env.RESEND_API_KEY.trim(),
      "content-type": "application/json",
      "idempotency-key": "kit-" + s.id,
    },
    body: JSON.stringify({
      from: (env.MAIL_FROM || "Old Ink Records <keepers@oldinkrecords.com>").trim(),
      to: [email],
      reply_to: (env.MAIL_REPLY_TO || "info@oldinkrecords.com").trim(),
      subject: "Your Keeper's Kit is here",
      html: kitEmailHtml(name),
      text: kitEmailText(name),
    }),
  });
  if (!res.ok) return new Response("Email failed: " + res.status, { status: 502 }); // Stripe retries
  // Keep a buyer list in the Sheet for the January Year in Review (best effort, never blocks delivery).
  if (env.SHEET_URL && env.SHEET_TOKEN && ctx) {
    ctx.waitUntil(fetch(env.SHEET_URL.trim(), {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ token: env.SHEET_TOKEN.trim(), email, source: "kit-buyer" }).toString(),
    }).catch(() => {}));
  }
  return new Response("Sent", { status: 200 });
}

async function verifyStripe(body, header, secret) {
  const parts = Object.create(null); const v1 = [];
  for (const kv of header.split(",")) {
    const i = kv.indexOf("="); if (i < 0) continue;
    const k = kv.slice(0, i).trim(), v = kv.slice(i + 1).trim();
    if (k === "v1") v1.push(v); else parts[k] = v;
  }
  const t = Number(parts.t);
  if (!t || !v1.length || Math.abs(Date.now() / 1000 - t) > 300) return false;
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const mac = new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(t + "." + body)));
  const hex = [...mac].map((b) => b.toString(16).padStart(2, "0")).join("");
  return v1.some((sig) => {
    if (sig.length !== hex.length) return false;
    let d = 0; for (let i = 0; i < hex.length; i++) d |= hex.charCodeAt(i) ^ sig.charCodeAt(i);
    return d === 0;
  });
}

function kitEmailText(name) {
  return `${name ? "Hi " + name + "," : "Hello,"}

Thank you for keeping your record with us. Your Keeper's Kit is ready.

The Keeper's Kit 2027 (workbook): ${KIT.kit}
The Keeper's Journal, Season One: ${KIT.journal}
The Gathering Guide: ${KIT.guide}

All three files, plus your quiz results if you took the quiz, are also here:
${KIT.page}

Save all three files to your device so they're yours for good. They're printable and fillable.

Your Last Year in Review and Life Review arrive by email the first week of January.

Old Ink Records
oldinkrecords.com`;
}

function kitEmailHtml(name) {
  const hi = name ? "Hi " + name.replace(/[<>&"]/g, "") + "," : "Hello,";
  const btn = (href, label) => `<a href="${href}" style="display:inline-block;background:#00875A;color:#ffffff;text-decoration:none;font-weight:600;padding:12px 20px;border-radius:999px;margin:6px 0">${label}</a>`;
  return `<!doctype html><html><body style="margin:0;background:#f6f3ec;font-family:Georgia,'Times New Roman',serif;color:#1d1913">
<div style="max-width:560px;margin:0 auto;padding:32px 22px">
<p style="font-family:Arial,sans-serif;font-size:12px;letter-spacing:.14em;text-transform:uppercase;color:#8a6a32;margin:0 0 18px">Old Ink Records</p>
<h1 style="font-size:28px;font-weight:normal;margin:0 0 18px">Your Keeper's Kit is here</h1>
<p style="font-size:17px;line-height:1.6">${hi}</p>
<p style="font-size:17px;line-height:1.6">Thank you for keeping your record with us. Your kit is ready to download.</p>
<p>${btn(KIT.kit, "Download the Keeper's Kit 2027")}<br>${btn(KIT.journal, "Download the Keeper's Journal")}<br>${btn(KIT.guide, "Download the Gathering Guide")}</p>
<p style="font-size:16px;line-height:1.6">All three files, plus your quiz results if you took the quiz, also live on <a href="${KIT.page}" style="color:#8a6a32">your download page</a>. Save them to your device so they're yours for good. They're printable and fillable.</p>
<p style="font-size:16px;line-height:1.6">Your Last Year in Review and Life Review arrive by email the first week of January.</p>
<p style="font-size:16px;line-height:1.6;margin-top:28px">Old Ink Records<br><a href="https://oldinkrecords.com" style="color:#8a6a32">oldinkrecords.com</a></p>
</div></body></html>`;
}

// ---------- Free Journal pages: welcome email (Dec 19, 2026) ----------
const SAMPLE = {
  pdf: "https://oldinkrecords.com/kit/keepers-journal-part-one-sample-3e7d.pdf",
  part: "https://oldinkrecords.com/shows/art-of-record-keeping/ep-1",
  kit: "https://oldinkrecords.com/keepers",
};

async function welcomeSample(request, env) {
  if (request.method !== "POST") return new Response("Method not allowed", { status: 405 });
  const origin = request.headers.get("origin") || "";
  if (!/^https:\/\/(www\.)?oldinkrecords\.com$/.test(origin)) return new Response("Forbidden", { status: 403 });
  if (!env.RESEND_API_KEY) return new Response("Not configured", { status: 503 });
  let form;
  try { form = await request.formData(); } catch { return new Response("Bad request", { status: 400 }); }
  if (String(form.get("website") || "").trim() !== "") return new Response(null, { status: 204 }); // honeypot
  const email = String(form.get("email") || "").trim().toLowerCase();
  if (!EMAIL.test(email)) return new Response("Bad email", { status: 400 });
  // One welcome email per address per day.
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(email));
  const hash = [...new Uint8Array(digest)].map(b => b.toString(16).padStart(2, "0")).join("").slice(0, 32);
  const day = new Date().toISOString().slice(0, 10);
  const cache = caches.default;
  const key = new Request("https://oldinkrecords.com/__welcome-sample/" + hash + "/" + day);
  if (await cache.match(key)) return new Response(null, { status: 204 });
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      "authorization": "Bearer " + env.RESEND_API_KEY.trim(),
      "content-type": "application/json",
      "idempotency-key": "sample-" + hash + "-" + day,
    },
    body: JSON.stringify({
      from: (env.MAIL_FROM || "Old Ink Records <keepers@oldinkrecords.com>").trim(),
      to: [email],
      reply_to: (env.MAIL_REPLY_TO || "info@oldinkrecords.com").trim(),
      subject: "Your free Keeper's Journal pages",
      html: sampleEmailHtml(),
      text: sampleEmailText(),
    }),
  });
  if (!res.ok) return new Response("Email failed: " + res.status, { status: 502 });
  await cache.put(key, new Response("1", { headers: { "cache-control": "max-age=86400" } }));
  return new Response(null, { status: 204 });
}

function sampleEmailText() {
  return `Hello,

Thank you for joining Old Ink Records. Here are your free Part One pages from the Keeper's Journal:
${SAMPLE.pdf}

Print them or fill them in on screen while you listen to Part One of The Art of Record Keeping:
${SAMPLE.part}

The Keeper's Kit has Journal pages for every Part, plus the Personal Log, Regular Pattern Reviews, life admin pages and more:
${SAMPLE.kit}

Our letters come from info@oldinkrecords.com. Add that address to your contacts so they don't land in spam.

Old Ink Records
oldinkrecords.com`;
}

function sampleEmailHtml() {
  const btn = (href, label) => `<a href="${href}" style="display:inline-block;background:#1d1913;color:#ffffff;text-decoration:none;font-weight:600;padding:12px 20px;border-radius:999px;margin:6px 0">${label}</a>`;
  return `<!doctype html><html><body style="margin:0;background:#f6f3ec;font-family:Georgia,'Times New Roman',serif;color:#1d1913">
<div style="max-width:560px;margin:0 auto;padding:32px 22px">
<p style="font-family:Arial,sans-serif;font-size:12px;letter-spacing:.14em;text-transform:uppercase;color:#1d1913;margin:0 0 18px">Old Ink Records</p>
<h1 style="font-size:28px;font-weight:normal;margin:0 0 18px">Your free Journal pages</h1>
<p style="font-size:17px;line-height:1.6">Hello,</p>
<p style="font-size:17px;line-height:1.6">Thank you for joining Old Ink Records. Here are your free Part One pages from the Keeper's Journal.</p>
<p>${btn(SAMPLE.pdf, "Download Your Pages (PDF)")}</p>
<p style="font-size:16px;line-height:1.6">Print them or fill them in on screen while you <a href="${SAMPLE.part}" style="color:#1d1913">listen to Part One of The Art of Record Keeping</a>.</p>
<p style="font-size:16px;line-height:1.6">The <a href="${SAMPLE.kit}" style="color:#1d1913">Keeper's Kit</a> has Journal pages for every Part, plus the Personal Log, Regular Pattern Reviews, life admin pages and more.</p>
<p style="font-size:15px;line-height:1.6;color:#5d5142">Our letters come from info@oldinkrecords.com. Add that address to your contacts so they don't land in spam.</p>
<p style="font-size:16px;line-height:1.6;margin-top:28px">Old Ink Records<br><a href="https://oldinkrecords.com" style="color:#1d1913">oldinkrecords.com</a></p>
</div></body></html>`;
}
