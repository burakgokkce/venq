// Shows the signed-in account (avatar, name, menu) in the top-right corner.
// Reads the session the account page keeps for this tab; one quiet call checks the plan badge.
(function () {
  const KEY = "lk-web-auth";
  const L = {
    tr: { account: "Profil ve kullanım", dl: "İndirmeler", plan: "Paket", signout: "Çıkış yap", menu: "Hesap menüsü" },
    en: { account: "Profile and usage", dl: "Downloads", plan: "Plan", signout: "Sign out", menu: "Account menu" },
  };
  const t = k => (L[(document.documentElement.lang || "en").slice(0, 2)] || L.en)[k];

  function session() {
    try {
      const s = JSON.parse(localStorage.getItem(KEY) || sessionStorage.getItem(KEY) || "null");
      return s && s.user && s.refresh_token ? s : null;
    } catch (_) { return null; }
  }

  const css = `
.lk-acct{position:relative;display:inline-flex}
.lk-acct-btn{display:inline-flex;align-items:center;gap:8px;height:34px;padding:0 10px 0 3px;border:1px solid rgba(127,127,127,.35);border-radius:999px;background:none;color:inherit;font:inherit;font-size:13px;font-weight:500;cursor:pointer;max-width:200px}
.lk-acct-btn:hover{background:rgba(127,127,127,.12)}
.lk-acct-btn:focus-visible{outline:2px solid #1E6B47;outline-offset:2px}
.lk-acct-av{width:26px;height:26px;border-radius:50%;flex:none;display:grid;place-items:center;overflow:hidden;background:#1E6B47;color:#fff;font-size:12px;font-weight:600}
.lk-acct-av img{width:100%;height:100%;object-fit:cover}
.lk-acct-name{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.lk-acct-car{opacity:.6;flex:none}
.lk-acct-menu{position:absolute;right:0;top:calc(100% + 8px);min-width:230px;background:#F6F7F3;color:#0B0B0E;border:1px solid rgba(11,11,14,.11);border-radius:14px;box-shadow:0 12px 32px rgba(11,11,14,.16);padding:6px;z-index:200}
.lk-acct-menu[hidden]{display:none}
.lk-acct-who{padding:10px 12px 10px;border-bottom:1px solid rgba(11,11,14,.11);margin-bottom:4px;font-size:13px;line-height:1.35}
.lk-acct-who b{display:block;font-weight:600}
.lk-acct-who span{color:#5A6058;word-break:break-all}
.lk-acct-menu a,.lk-acct-menu button{display:block;width:100%;text-align:left;padding:9px 12px;border:0;border-radius:9px;background:none;color:inherit;font:inherit;font-size:14px;text-decoration:none;cursor:pointer}
.lk-acct-menu a:hover,.lk-acct-menu button:hover,.lk-acct-menu a:focus-visible,.lk-acct-menu button:focus-visible{background:rgba(11,11,14,.06);outline:none}
.lk-acct-prem{flex:none;display:inline-flex;align-items:center;gap:3px;padding:2px 7px;border-radius:999px;font-size:10.5px;font-weight:700;letter-spacing:.04em;background:linear-gradient(135deg,#f6d77a,#e0a83a);color:#3b2600}
.lk-acct-prem.starter{background:linear-gradient(135deg,#bfe8cf,#7cc79c);color:#0f3d24}
.lk-acct-prem.unlimited{background:linear-gradient(135deg,#d9c8ff,#9b7cf0);color:#22114f}
@media (max-width:760px){.lk-acct-name,.lk-acct-car{display:none}.lk-acct-btn{padding:0 3px}}`;

  let root = null, placeholder = null;

  // Paid plan badge: from the account page's last read, refreshed in the background.
  const PN = { pro: "PRO", starter: { tr: "BAŞLANGIÇ", en: "STARTER" }, unlimited: { tr: "SINIRSIZ", en: "UNLIMITED" } };
  function cached(id) { try { const c = JSON.parse(localStorage.getItem("lk-plan") || "null"); return c && c.id === id ? c : null; } catch (_) { return null; } }
  function badge(id) {
    const c = cached(id); if (!c) return null;
    const plan = c.unl ? "unlimited" : c.plan;
    if (!PN[plan] || plan === "free") return null;
    const lang = (document.documentElement.lang || "en").slice(0, 2) === "tr" ? "tr" : "en";
    const el = document.createElement("span");
    el.className = "lk-acct-prem " + plan;
    el.innerHTML = '<svg viewBox="0 0 24 24" width="10" height="10" aria-hidden="true"><path d="M3 7.5l4.6 4.1L12 4.5l4.4 7.1L21 7.5 19.2 19H4.8z" fill="currentColor"/></svg>';
    const tx = document.createElement("span"); tx.textContent = typeof PN[plan] === "string" ? PN[plan] : PN[plan][lang];
    el.append(tx);
    return el;
  }
  let checked = false;
  async function check(s) {
    const cfg = window.VENQ_CONFIG || {};
    if (checked || !cfg.supabaseUrl || !s.access_token) return; checked = true;
    if (s.expires_at && s.expires_at * 1000 < Date.now()) return;
    try {
      const r = await fetch(cfg.supabaseUrl + "/rest/v1/rpc/lk_quota", { method: "POST", headers: { apikey: cfg.supabaseAnonKey, Authorization: "Bearer " + s.access_token, "Content-Type": "application/json" }, body: "{}" });
      if (!r.ok) return;
      const q = await r.json(), old = localStorage.getItem("lk-plan");
      const now = JSON.stringify({ id: s.user.id, plan: q && q.plan, unl: !!(q && q.unlimited) });
      if (now !== old) { localStorage.setItem("lk-plan", now); refresh(); }
    } catch (_) {}
  }

  function build(s) {
    const u = s.user, m = u.user_metadata || {};
    const name = (m.full_name || m.name || u.email || "").trim();
    const first = name.split(/\s+/)[0] || name;
    const pic = m.avatar_url || m.picture || "";

    const wrap = document.createElement("div");
    wrap.className = "lk-acct";
    const btn = document.createElement("button");
    btn.type = "button"; btn.className = "lk-acct-btn";
    btn.setAttribute("aria-haspopup", "menu"); btn.setAttribute("aria-expanded", "false");
    btn.setAttribute("aria-label", t("menu") + ": " + (u.email || name));

    const av = document.createElement("span");
    av.className = "lk-acct-av";
    const initial = () => { av.textContent = (name[0] || "?").toUpperCase(); };
    if (/^https:\/\//.test(pic)) {
      const img = document.createElement("img");
      img.alt = ""; img.referrerPolicy = "no-referrer"; img.src = pic;
      img.onerror = () => { img.remove(); initial(); };
      av.appendChild(img);
    } else initial();

    const nm = document.createElement("span");
    nm.className = "lk-acct-name"; nm.textContent = first;
    const car = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    car.setAttribute("class", "lk-acct-car"); car.setAttribute("width", "12"); car.setAttribute("height", "12");
    car.setAttribute("viewBox", "0 0 24 24"); car.setAttribute("aria-hidden", "true");
    car.innerHTML = '<path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>';
    btn.append(av, nm);
    const prem = badge(u.id);
    if (prem) btn.append(prem);
    btn.append(car);

    const menu = document.createElement("div");
    menu.className = "lk-acct-menu"; menu.setAttribute("role", "menu"); menu.hidden = true;
    const who = document.createElement("div");
    who.className = "lk-acct-who";
    const b = document.createElement("b"); b.textContent = name;
    const em = document.createElement("span"); em.textContent = u.email && u.email !== name ? u.email : "";
    who.append(b, em);
    const acc = document.createElement("a");
    acc.href = "account.html"; acc.setAttribute("role", "menuitem"); acc.dataset.k = "account";
    const extra = ["dl", "plan"].map(k => { const a = document.createElement("a"); a.href = "account.html#" + (k === "plan" ? "pl" : "dl"); a.setAttribute("role", "menuitem"); a.dataset.k = k; return a; });
    // Same page: switch the tab instead of reloading.
    extra.forEach(a => a.addEventListener("click", e => { if (/account\.html$/.test(location.pathname)) { e.preventDefault(); location.hash = a.hash; const b = document.querySelector('[data-tab="' + a.hash.slice(1) + '"]'); if (b) b.click(); close(); } }));
    const out = document.createElement("button");
    out.type = "button"; out.setAttribute("role", "menuitem"); out.dataset.k = "signout";
    out.addEventListener("click", () => {
      const own = document.getElementById("signOut");
      if (own && /account\.html$/.test(location.pathname)) own.click();
      else location.href = "account.html?signout=1";
    });
    menu.append(who, acc, ...extra, out);

    const close = () => { menu.hidden = true; btn.setAttribute("aria-expanded", "false"); };
    btn.addEventListener("click", e => {
      e.stopPropagation();
      const open = menu.hidden;
      if (open) { acc.textContent = t("account"); extra.forEach(a => a.textContent = t(a.dataset.k)); out.textContent = t("signout"); }
      menu.hidden = !open; btn.setAttribute("aria-expanded", String(open));
      if (open) acc.focus();
    });
    document.addEventListener("click", e => { if (!wrap.contains(e.target)) close(); });
    document.addEventListener("keydown", e => { if (e.key === "Escape" && !menu.hidden) { close(); btn.focus(); } });

    wrap.append(btn, menu);
    return wrap;
  }

  function refresh() {
    const s = session();
    if (root) { root.remove(); root = null; }
    if (placeholder) placeholder.style.display = s ? "none" : "";
    if (!s) return;
    const slot = document.querySelector("[data-account-slot]");
    if (!slot) return;
    // Replace the "Get venQ / Sign in" link with the account button.
    placeholder = slot.matches("a") ? slot : null;
    root = build(s);
    check(s);
    if (placeholder) { placeholder.style.display = "none"; placeholder.after(root); }
    else slot.appendChild(root);
  }

  const style = document.createElement("style");
  style.textContent = css;
  document.head.appendChild(style);
  window.lkAccountChip = { refresh };
  // Keep every open tab in step when another tab signs in or out.
  window.addEventListener("storage", e => { if (e.key === null || e.key === KEY) refresh(); });
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", refresh);
  else refresh();
})();
