import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Check, Copy, ExternalLink, LogOut, Plus, Save, Trash2, Zap } from "lucide-react";
import { api, gbp } from "../api";

export default function Dashboard() {
  const nav = useNavigate();
  const [user, setUser] = useState(null);
  const [widget, setWidget] = useState(null);
  const [leads, setLeads] = useState([]);
  const [tab, setTab] = useState("builder");
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState("");
  const [copied, setCopied] = useState(false);

  const load = async () => {
    try {
      const [{ data: me }, { data: leadList }] = await Promise.all([api.get("/me"), api.get("/leads")]);
      setUser(me.user);
      setWidget(me.widget);
      setLeads(leadList);
    } catch {
      localStorage.removeItem("qp_token");
      nav("/auth");
    }
  };

  useEffect(() => {
    load();
  }, []);

  if (!widget || !user) {
    return <div className="min-h-screen bg-zinc-950 text-zinc-400 grid place-items-center font-mono text-sm">Loading dashboard…</div>;
  }

  const origin = window.location.origin;
  const publicUrl = `${origin}/embed/${widget.widget_id}`;
  const embedCode = `<iframe src="${publicUrl}" width="100%" height="680" style="border:0;border-radius:24px;max-width:720px;" loading="lazy"></iframe>`;

  const updateItem = (idx, key, val) => {
    const next = widget.items.map((it, i) => (i === idx ? { ...it, [key]: key === "price" ? Number(val) : val } : it));
    setWidget({ ...widget, items: next });
  };

  const addItem = () => {
    setWidget({
      ...widget,
      items: [...widget.items, { id: `itm_${Date.now().toString(36)}`, code: "NEW", label: "New service", price: 100 }],
    });
  };

  const removeItem = (idx) => {
    if (widget.items.length <= 1) return;
    setWidget({ ...widget, items: widget.items.filter((_, i) => i !== idx) });
  };

  const saveWidget = async (e) => {
    e.preventDefault();
    setSaving(true);
    setSavedMsg("");
    try {
      const { data } = await api.put("/widget", widget);
      setWidget(data);
      setSavedMsg("Saved & live!");
      setTimeout(() => setSavedMsg(""), 2500);
    } finally {
      setSaving(false);
    }
  };

  const changeLeadStatus = async (leadId, status) => {
    const { data } = await api.patch(`/leads/${leadId}/status?status=${status}`);
    setLeads((ls) => ls.map((l) => (l.lead_id === leadId ? data : l)));
  };

  const copyEmbed = () => {
    navigator.clipboard.writeText(embedCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const logout = async () => {
    await api.post("/auth/logout").catch(() => null);
    localStorage.removeItem("qp_token");
    nav("/");
  };

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-50">
      <header className="border-b border-white/10 bg-zinc-900/50">
        <div className="max-w-6xl mx-auto px-5 py-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="w-9 h-9 rounded-xl bg-yellow-400 text-black grid place-items-center">
              <Zap className="w-5 h-5" />
            </span>
            <div>
              <p className="font-black text-base leading-none">{user.business_name}</p>
              <p className="font-mono text-[11px] text-zinc-400 mt-1">Widget ID: {widget.widget_id}</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <a
              href={publicUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full border border-white/15 px-4 py-2 text-xs font-mono uppercase hover:bg-white/10"
            >
              Preview Live <ExternalLink className="w-3.5 h-3.5" />
            </a>
            <button
              onClick={logout}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/15 px-4 py-2 text-xs font-mono uppercase text-zinc-400 hover:text-white"
            >
              <LogOut className="w-3.5 h-3.5" /> Log out
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-5 py-8 space-y-8">
        <div className="rounded-3xl border border-yellow-400/30 bg-yellow-400/5 p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="min-w-0 flex-1">
            <p className="font-mono text-xs uppercase tracking-wider text-yellow-400">1-Line Website Embed Code</p>
            <code className="block mt-2 rounded-xl bg-black/60 border border-white/10 p-3 text-xs font-mono text-zinc-300 overflow-x-auto">
              {embedCode}
            </code>
          </div>
          <button
            onClick={copyEmbed}
            className="shrink-0 inline-flex items-center justify-center gap-2 rounded-full bg-yellow-400 text-black font-black uppercase text-xs tracking-wider px-5 py-3 hover:bg-yellow-300"
          >
            {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
            {copied ? "Copied!" : "Copy Embed"}
          </button>
        </div>

        <div className="flex gap-2">
          {[
            ["builder", "Widget Builder & Prices"],
            ["leads", `Customer Quotes (${leads.length})`],
          ].map(([k, label]) => (
            <button
              key={k}
              onClick={() => setTab(k)}
              className={`rounded-full px-5 py-2.5 font-mono text-xs uppercase tracking-wider ${
                tab === k ? "bg-yellow-400 text-black font-bold" : "border border-white/15 text-zinc-400 hover:text-white"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {tab === "builder" ? (
          <form onSubmit={saveWidget} className="rounded-3xl border border-white/10 bg-zinc-900/60 p-6 sm:p-8 space-y-6">
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block font-mono text-[11px] uppercase text-zinc-400 mb-1.5">Calculator Headline</label>
                <input
                  value={widget.title}
                  onChange={(e) => setWidget({ ...widget, title: e.target.value })}
                  className="w-full rounded-xl border border-white/15 bg-black/50 px-3.5 py-2.5 text-sm outline-none focus:border-yellow-400"
                />
              </div>
              <div>
                <label className="block font-mono text-[11px] uppercase text-zinc-400 mb-1.5">Brand Accent Colour</label>
                <div className="flex items-center gap-3">
                  <input
                    type="color"
                    value={widget.accent_color || "#facc15"}
                    onChange={(e) => setWidget({ ...widget, accent_color: e.target.value })}
                    className="h-10 w-14 rounded-lg bg-transparent border border-white/15 cursor-pointer"
                  />
                  <span className="font-mono text-xs text-zinc-400">{widget.accent_color}</span>
                </div>
              </div>
            </div>

            <div>
              <label className="block font-mono text-[11px] uppercase text-zinc-400 mb-1.5">Subtitle</label>
              <input
                value={widget.subtitle}
                onChange={(e) => setWidget({ ...widget, subtitle: e.target.value })}
                className="w-full rounded-xl border border-white/15 bg-black/50 px-3.5 py-2.5 text-sm outline-none focus:border-yellow-400"
              />
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <p className="font-mono text-xs uppercase tracking-wider text-zinc-300">Services &amp; Guide Prices (£)</p>
                <button
                  type="button"
                  onClick={addItem}
                  className="inline-flex items-center gap-1 rounded-full border border-white/20 px-3.5 py-1.5 text-xs font-mono hover:bg-white/10"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Service
                </button>
              </div>

              {widget.items.map((it, idx) => (
                <div key={it.id} className="grid grid-cols-12 gap-2 items-center">
                  <input
                    placeholder="Tag"
                    value={it.code}
                    onChange={(e) => updateItem(idx, "code", e.target.value)}
                    className="col-span-3 sm:col-span-2 rounded-xl border border-white/15 bg-black/50 px-3 py-2 text-xs font-mono outline-none"
                  />
                  <input
                    placeholder="Service name"
                    value={it.label}
                    onChange={(e) => updateItem(idx, "label", e.target.value)}
                    className="col-span-5 sm:col-span-6 rounded-xl border border-white/15 bg-black/50 px-3 py-2 text-sm outline-none"
                  />
                  <input
                    type="number"
                    step="0.01"
                    placeholder="Price"
                    value={it.price}
                    onChange={(e) => updateItem(idx, "price", e.target.value)}
                    className="col-span-3 rounded-xl border border-white/15 bg-black/50 px-3 py-2 text-sm font-mono outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => removeItem(idx)}
                    className="col-span-1 grid place-items-center text-zinc-500 hover:text-red-400"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>

                       <div className="flex items-center gap-4 pt-2">
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 rounded-full bg-yellow-400 text-black font-black uppercase text-xs tracking-wider px-6 py-3.5 hover:bg-yellow-300 disabled:opacity-50"
              >
                <Save className="w-4 h-4" /> {saving ? "Saving…" : "Save Changes"}
              </button>
              {savedMsg && <span className="font-mono text-xs text-emerald-400">{savedMsg}</span>}
            </div>
          </form>
        ) : (
          <div className="space-y-4">
            {leads.length === 0 ? (
              <div className="rounded-3xl border border-white/10 bg-zinc-900/50 p-10 text-center text-zinc-400 text-sm">
                No quotes yet. Share or embed your widget link to start capturing leads!
              </div>
            ) : (
              leads.map((l) => (
                <div
                  key={l.lead_id}
                  className="rounded-3xl border border-white/10 bg-zinc-900/60 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <span className="font-black text-lg">{l.customer_name}</span>
                      <span className="rounded-full bg-white/10 px-2.5 py-0.5 font-mono text-xs">{l.postcode}</span>
                      <a href={`tel:${l.phone}`} className="font-mono text-xs text-yellow-400 underline">
                        {l.phone}
                      </a>
                    </div>
                    <p className="text-xs font-mono text-zinc-400">
                      {l.selected_items.map((i) => `${i.label} (${gbp(i.price)})`).join(" · ")}
                    </p>
                    {l.notes && <p className="text-xs text-zinc-300 italic">“{l.notes}”</p>}
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="font-mono font-black text-xl text-yellow-400">{gbp(l.total_price)}</span>
                    <select
                      value={l.status}
                      onChange={(e) => changeLeadStatus(l.lead_id, e.target.value)}
                      className="rounded-full border border-white/20 bg-zinc-950 px-3 py-1.5 font-mono text-xs uppercase"
                    >
                      <option value="new">New</option>
                      <option value="contacted">Contacted</option>
                      <option value="won">Won</option>
                    </select>
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </main>
    </div>
  );
}

