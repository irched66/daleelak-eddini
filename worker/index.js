const SESSION_SECONDS = 12 * 60 * 60;
const PBKDF2_ITERATIONS = 310000;
const encoder = new TextEncoder();

function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...headers }
  });
}
function cookie(name, value, maxAge) {
  return `${name}=${value}; Path=/api/admin; HttpOnly; Secure; SameSite=Strict; Max-Age=${maxAge}`;
}
function randomHex(bytes = 32) {
  const data = crypto.getRandomValues(new Uint8Array(bytes));
  return [...data].map(x => x.toString(16).padStart(2, "0")).join("");
}
async function sha256(value) {
  const digest = await crypto.subtle.digest("SHA-256", encoder.encode(value));
  return [...new Uint8Array(digest)].map(x => x.toString(16).padStart(2, "0")).join("");
}
async function passwordHash(password, salt) {
  const key = await crypto.subtle.importKey("raw", encoder.encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", salt: encoder.encode(salt), iterations: PBKDF2_ITERATIONS, hash: "SHA-256" }, key, 256);
  return [...new Uint8Array(bits)].map(x => x.toString(16).padStart(2, "0")).join("");
}
function safeEqual(a, b) {
  if (typeof a !== "string" || typeof b !== "string" || a.length !== b.length) return false;
  let out = 0;
  for (let i = 0; i < a.length; i++) out |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return out === 0;
}
function clientIp(request) { return request.headers.get("CF-Connecting-IP") || "unknown"; }
function sameOrigin(request) {
  const origin = request.headers.get("Origin");
  return !origin || origin === new URL(request.url).origin;
}
async function bodyJson(request) {
  try { return await request.json(); } catch { return null; }
}
async function currentAdmin(request, env) {
  const raw = (request.headers.get("Cookie") || "").split(";").map(x => x.trim()).find(x => x.startsWith("daleel_session="))?.slice("daleel_session=".length);
  if (!raw) return null;
  const tokenHash = await sha256(raw);
  const row = await env.DB.prepare(
    "SELECT u.id,u.email,u.role FROM admin_sessions s JOIN admin_users u ON u.id=s.admin_id WHERE s.token_hash=? AND s.expires_at>datetime('now') AND u.active=1"
  ).bind(tokenHash).first();
  if (row) await env.DB.prepare("UPDATE admin_sessions SET last_seen_at=datetime('now') WHERE token_hash=?").bind(tokenHash).run();
  return row || null;
}
async function audit(env, adminId, action, target, ip) {
  await env.DB.prepare("INSERT INTO admin_audit_log(admin_id,action,target,ip_hash) VALUES(?,?,?,?)")
    .bind(adminId, action, target || null, await sha256(ip)).run();
}
async function loginAllowed(env, ip) {
  const hash = await sha256(ip);
  const row = await env.DB.prepare("SELECT COUNT(*) AS n FROM login_attempts WHERE ip_hash=? AND attempted_at>datetime('now','-15 minutes') AND succeeded=0").bind(hash).first();
  return (row?.n || 0) < 8;
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname;
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: { "Allow": "GET,POST,PUT,OPTIONS" } });
    if (path === "/api/health" && request.method === "GET") return json({ ok: true, service: "daleelak-eddini-api" });

    if (path === "/api/assistant" && request.method === "POST") {
      if (!sameOrigin(request)) return json({ error: "Origin غير مسموح" }, 403);
      const data = await bodyJson(request);
      const question = String(data?.question || "").trim();
      const requested = String(data?.provider || "auto");
      if (!question || question.length > 2000) return json({ error: "اكتب سؤالاً لا يتجاوز 2000 حرف." }, 400);
      const providers = {
        openai: { key: env.OPENAI_API_KEY, name: "ChatGPT (OpenAI)" },
        anthropic: { key: env.ANTHROPIC_API_KEY, name: "Claude" },
        gemini: { key: env.GEMINI_API_KEY, name: "Gemini" }
      };
      if (!["auto", "openai", "anthropic", "gemini"].includes(requested)) return json({ error: "محرك الإجابة غير معروف." }, 400);
      const order = requested === "auto" ? ["openai", "anthropic", "gemini"] : [requested];
      const available = order.filter(name => providers[name].key);
      if (!available.length) return json({ error: "لم تُضف مفاتيح API للمحركات بعد. على مسؤول المنصة إضافة OPENAI_API_KEY و/أو ANTHROPIC_API_KEY و/أو GEMINI_API_KEY في أسرار Cloudflare Worker." }, 503);
      // Limit public usage to 8 questions per IP per minute to protect API quota.
      const ipHash = await sha256(clientIp(request));
      const now = Math.floor(Date.now() / 1000);
      await env.DB.prepare("CREATE TABLE IF NOT EXISTS assistant_rate_limits (ip_hash TEXT PRIMARY KEY, window_start INTEGER NOT NULL, request_count INTEGER NOT NULL)").run();
      await env.DB.prepare("INSERT INTO assistant_rate_limits(ip_hash,window_start,request_count) VALUES(?,?,1) ON CONFLICT(ip_hash) DO UPDATE SET window_start=CASE WHEN excluded.window_start-assistant_rate_limits.window_start>=60 THEN excluded.window_start ELSE assistant_rate_limits.window_start END, request_count=CASE WHEN excluded.window_start-assistant_rate_limits.window_start>=60 THEN 1 ELSE assistant_rate_limits.request_count+1 END").bind(ipHash, now).run();
      const limit = await env.DB.prepare("SELECT request_count FROM assistant_rate_limits WHERE ip_hash=?").bind(ipHash).first();
      if ((limit?.request_count || 0) > 8) return json({ error: "تم تجاوز عدد الأسئلة المسموح مؤقتاً. حاول بعد دقيقة." }, 429);
      const system = "أنت مساعد تثقيفي ديني محترم باللغة التي يكتب بها المستخدم. أجب بوضوح وتوازن. استند إلى القرآن والسنة الصحيحة والمصادر الإسلامية المعروفة. لا تختلق آيات أو أحاديث أو أرقام تخريج أو أسماء علماء أو روابط. إذا لم تكن متأكداً من صحة نص أو مرجع فصرّح بذلك ولا تنسبه. بيّن وجود خلاف معتبر بين المذاهب عند الحاجة، ولا تصدر فتوى ملزمة في الطلاق أو المواريث أو المعاملات المعقدة أو الحالات الشخصية؛ وجّه السائل إلى إمام أو جهة إفتاء موثوقة. لا تدّع أنك بحثت في مصادر مباشرة إن لم تفعل. لا تقدم إجابة تخمينية.";
      let lastError = "تعذر الحصول على إجابة من المحركات المتاحة.";
      for (const name of available) {
        try {
          let answer = "";
          if (name === "openai") {
            const r = await fetch("https://api.openai.com/v1/chat/completions", {
              method: "POST", headers: { "Authorization": "Bearer " + providers.openai.key, "Content-Type": "application/json" },
              body: JSON.stringify({ model: "gpt-4.1-mini", temperature: 0.2, max_tokens: 1200, messages: [{ role: "system", content: system }, { role: "user", content: question }] })
            });
            const d = await r.json();
            if (!r.ok) throw new Error(d?.error?.message || "OpenAI API error");
            answer = d?.choices?.[0]?.message?.content || "";
          } else if (name === "anthropic") {
            const r = await fetch("https://api.anthropic.com/v1/messages", {
              method: "POST", headers: { "x-api-key": providers.anthropic.key, "anthropic-version": "2023-06-01", "content-type": "application/json" },
              body: JSON.stringify({ model: "claude-3-5-haiku-latest", max_tokens: 1200, system, messages: [{ role: "user", content: question }] })
            });
            const d = await r.json();
            if (!r.ok) throw new Error(d?.error?.message || "Anthropic API error");
            answer = (d?.content || []).filter(x => x.type === "text").map(x => x.text).join("\\n");
          } else {
            const r = await fetch("https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=" + encodeURIComponent(providers.gemini.key), {
              method: "POST", headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ systemInstruction: { parts: [{ text: system }] }, contents: [{ role: "user", parts: [{ text: question }] }], generationConfig: { temperature: 0.2, maxOutputTokens: 1200 } })
            });
            const d = await r.json();
            if (!r.ok) throw new Error(d?.error?.message || "Gemini API error");
            answer = (d?.candidates?.[0]?.content?.parts || []).map(x => x.text || "").join("");
          }
          if (!answer.trim()) throw new Error("وصل رد فارغ من المحرك.");
          return json({ ok: true, answer: answer.trim(), provider: name, providerName: providers[name].name });
        } catch (error) {
          lastError = String(error?.message || error).slice(0, 240);
        }
      }
      return json({ error: "تعذر الحصول على إجابة. " + lastError }, 502);
    }

    if (path === "/api/content" && request.method === "GET") {
      const { results } = await env.DB.prepare("SELECT slug,title,body,updated_at FROM site_content WHERE status='published' ORDER BY slug").all();
      return json({ items: results || [] }, 200, { "cache-control": "public, max-age=60" });
    }

    if (path === "/api/admin/setup" && request.method === "POST") {
      if (!sameOrigin(request)) return json({ error: "Origin غير مسموح" }, 403);
      if (!env.BOOTSTRAP_SECRET) return json({ error: "إعداد التهيئة الأولية غير مفعّل على الخادم" }, 503);
      const supplied = request.headers.get("X-Bootstrap-Secret") || "";
      if (!safeEqual(supplied, env.BOOTSTRAP_SECRET)) return json({ error: "بيانات التهيئة غير صحيحة" }, 403);
      const count = await env.DB.prepare("SELECT COUNT(*) AS n FROM admin_users").first();
      if ((count?.n || 0) !== 0) return json({ error: "تم إنشاء حساب المشرف مسبقاً" }, 409);
      const data = await bodyJson(request);
      const email = String(data?.email || "").trim().toLowerCase();
      const password = String(data?.password || "");
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || password.length < 14 || password.length > 256)
        return json({ error: "أدخل بريداً صحيحاً وكلمة مرور من 14 حرفاً على الأقل" }, 400);
      const id = crypto.randomUUID(), salt = randomHex(16), hash = await passwordHash(password, salt);
      await env.DB.prepare("INSERT INTO admin_users(id,email,password_hash,password_salt,role) VALUES(?,?,?,?,'admin')").bind(id,email,hash,salt).run();
      await audit(env,id,"admin.initialized","admin_users",clientIp(request));
      return json({ ok: true, message: "تم إنشاء حساب المشرف. احذف سر التهيئة BOOTSTRAP_SECRET من إعدادات الخادم فوراً." }, 201);
    }

    if (path === "/api/admin/login" && request.method === "POST") {
      if (!sameOrigin(request)) return json({ error: "Origin غير مسموح" }, 403);
      const ip = clientIp(request);
      if (!(await loginAllowed(env, ip))) return json({ error: "محاولات كثيرة. حاول بعد 15 دقيقة." }, 429);
      const data = await bodyJson(request);
      const email = String(data?.email || "").trim().toLowerCase();
      const password = String(data?.password || "");
      const user = await env.DB.prepare("SELECT id,email,password_hash,password_salt FROM admin_users WHERE email=? AND active=1").bind(email).first();
      const candidate = user ? await passwordHash(password, user.password_salt) : await passwordHash(password || "invalid", "constant-time-dummy-salt");
      const ok = !!user && safeEqual(candidate, user.password_hash);
      await env.DB.prepare("INSERT INTO login_attempts(ip_hash,succeeded) VALUES(?,?)").bind(await sha256(ip), ok ? 1 : 0).run();
      if (!ok) return json({ error: "البريد الإلكتروني أو كلمة المرور غير صحيحة" }, 401);
      const token = randomHex(32), tokenHash = await sha256(token), sessionId = crypto.randomUUID();
      await env.DB.prepare("INSERT INTO admin_sessions(id,admin_id,token_hash,expires_at) VALUES(?,?,?,datetime('now', '+12 hours'))").bind(sessionId,user.id,tokenHash).run();
      await audit(env,user.id,"admin.login","admin_sessions",ip);
      return json({ ok: true, email: user.email }, 200, { "set-cookie": cookie("daleel_session",token,SESSION_SECONDS) });
    }

    if (path === "/api/admin/logout" && request.method === "POST") {
      if (!sameOrigin(request)) return json({ error: "Origin غير مسموح" }, 403);
      const admin = await currentAdmin(request,env);
      const raw = (request.headers.get("Cookie") || "").split(";").map(x=>x.trim()).find(x=>x.startsWith("daleel_session="))?.slice("daleel_session=".length);
      if (raw) await env.DB.prepare("DELETE FROM admin_sessions WHERE token_hash=?").bind(await sha256(raw)).run();
      if (admin) await audit(env,admin.id,"admin.logout","admin_sessions",clientIp(request));
      return json({ ok: true },200,{ "set-cookie": cookie("daleel_session","",0) });
    }

    if (path === "/api/admin/me" && request.method === "GET") {
      const admin = await currentAdmin(request,env);
      return admin ? json({ ok:true, admin }) : json({ error:"غير مصرح" },401);
    }

    if (path.startsWith("/api/admin/content/") && request.method === "PUT") {
      if (!sameOrigin(request)) return json({ error: "Origin غير مسموح" },403);
      const admin = await currentAdmin(request,env);
      if (!admin) return json({ error:"غير مصرح" },401);
      const slug = path.slice("/api/admin/content/".length);
      if (!/^[a-z0-9][a-z0-9-]{0,79}$/.test(slug)) return json({error:"معرّف المحتوى غير صالح"},400);
      const data = await bodyJson(request);
      const title = String(data?.title || "").trim(), body = String(data?.body || "");
      const status = data?.status === "draft" ? "draft" : "published";
      if (!title || title.length > 180 || body.length > 100000) return json({error:"بيانات المحتوى غير صالحة"},400);
      await env.DB.prepare("INSERT INTO site_content(slug,title,body,status,updated_by,updated_at) VALUES(?,?,?,?,?,datetime('now')) ON CONFLICT(slug) DO UPDATE SET title=excluded.title,body=excluded.body,status=excluded.status,updated_by=excluded.updated_by,updated_at=datetime('now')")
        .bind(slug,title,body,status,admin.id).run();
      await audit(env,admin.id,"content.upsert",slug,clientIp(request));
      return json({ok:true,slug});
    }
    return json({ error: "المسار غير موجود" },404);
  }
};