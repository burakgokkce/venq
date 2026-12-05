// Venq site analytics: page views and clicks, stored in our own Supabase
// (lk_events) through the lk_track RPC. A random visitor id lives in
// localStorage; no cookies, no third-party trackers, no page content.
(() => {
  const cfg = window.VENQ_CONFIG || {};
  window.lkTrack = () => {};
  if (!cfg.supabaseUrl || !cfg.supabaseAnonKey) return;

  let anon = null;
  try {
    anon = localStorage.getItem("lk-anon");
    if (!/^[a-f0-9]{32}$/.test(anon || "")) {
      anon = [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, "0")).join("");
      localStorage.setItem("lk-anon", anon);
    }
  } catch (_) { anon = null; }
  if (!anon) return;

  // token: pass the signed-in user's access token so the event is tied to them.
  window.lkTrack = (name, props = {}, token) => {
    const headers = { "content-type": "application/json", apikey: cfg.supabaseAnonKey };
    if (token) headers.Authorization = "Bearer " + token;
    return fetch(cfg.supabaseUrl + "/rest/v1/rpc/lk_track", {
      method: "POST", keepalive: true, headers,
      body: JSON.stringify({ p_name: name, p_path: location.pathname, p_anon: anon, p_props: props }),
    }).catch(() => {});
  };

  let ref = "";
  try { ref = document.referrer ? new URL(document.referrer).host : ""; } catch (_) {}
  // Our own pages and the sign-in round trip are not traffic sources.
  if (ref === location.host || /(^|\.)(accounts\.google\.com|github\.com|supabase\.co)$/.test(ref)) ref = "";
  window.lkTrack("page_view", { ref, lang: (navigator.language || "").slice(0, 5), w: innerWidth });

  document.addEventListener("click", e => {
    const el = e.target.closest("a,button");
    if (!el || el.dataset.noTrack !== undefined) return;
    const label = (el.dataset.track || el.dataset.i18n || el.dataset.t || el.dataset.provider || el.dataset.lang ||
                   el.getAttribute("href") || el.id || el.textContent || "").trim().slice(0, 60);
    window.lkTrack("click", { el: label });
  }, { capture: true });
})();
