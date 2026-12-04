// Worker: API /api/projects (KV: PORTFOLIO, secret: ADMIN_PASSWORD) + statyczne pliki z ./public
const json = (d, s = 200) => new Response(JSON.stringify(d), { status: s, headers: { "content-type": "application/json", "cache-control": "no-store" } });
const load = async (env) => JSON.parse((await env.PORTFOLIO.get("projects")) || "[]");

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname !== "/api/projects") {
      const res = await env.ASSETS.fetch(request);
      if (url.pathname.startsWith("/admin")) { const r = new Response(res.body, res); r.headers.set("X-Robots-Tag", "noindex"); return r; }
      return res;
    }
    if (request.method === "GET") return json(await load(env));
    if (!env.ADMIN_PASSWORD || request.headers.get("x-admin-password") !== env.ADMIN_PASSWORD) return json({ error: "Złe hasło" }, 401);
    let list = await load(env);
    if (request.method === "POST") {
      const p = await request.json();
      const item = { id: p.id || crypto.randomUUID(), name: String(p.name || "").slice(0, 80), type: p.type || "serwer", desc: String(p.desc || "").slice(0, 400), url: String(p.url || "").slice(0, 300), tags: String(p.tags || "").slice(0, 120) };
      if (!item.name) return json({ error: "Podaj nazwę" }, 400);
      const i = list.findIndex((x) => x.id === item.id);
      if (i >= 0) list[i] = item; else list.unshift(item);
    } else if (request.method === "DELETE") {
      const id = url.searchParams.get("id");
      list = list.filter((x) => x.id !== id);
    } else return json({ error: "Method not allowed" }, 405);
    await env.PORTFOLIO.put("projects", JSON.stringify(list));
    return json(list);
  },
};
