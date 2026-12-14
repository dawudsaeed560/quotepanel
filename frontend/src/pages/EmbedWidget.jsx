import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { Check, Loader2, ShieldCheck, Zap } from "lucide-react";
import { api, gbp } from "../api";

export default function EmbedWidget({ previewConfig }) {
  const { widgetId } = useParams();
  const [config, setConfig] = useState(previewConfig || null);
  const [loading, setLoading] = useState(!previewConfig);
  const [selected, setSelected] = useState(new Set());
  const [form, setForm] = useState({ customer_name: "", phone: "", postcode: "", notes: "" });
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(null);
  const [err, setErr] = useState("");

  useEffect(() => {
    if (previewConfig) {
      setConfig(previewConfig);
      setLoading(false);
      return;
    }
    api
      .get(`/public/widget/${widgetId}`)
      .then(({ data }) => {
        setConfig(data);
        if (data.items?.length) setSelected(new Set([data.items[0].id]));
      })
      .catch(() => setErr("Quote calculator not found."))
      .finally(() => setLoading(false));
  }, [widgetId, previewConfig]);

  if (loading) {
    return (
      <div className="min-h-[360px] grid place-items-center bg-zinc-950 text-zinc-400">
        <Loader2 className="w-6 h-6 animate-spin" />
      </div>
    );
  }

  if (!config) {
    return <div className="p-8 text-center text-red-400 font-mono text-sm">{err || "Unavailable"}</div>;
  }

  const accent = config.accent_color || "#facc15";
  const items = config.items || [];
  const chosenItems = items.filter((i) => selected.has(i.id));
  const total = chosenItems.reduce((s, i) => s + Number(i.price || 0), 0);

  const toggle = (id) => {
    setSelected((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  const submit = async (e) => {
    e.preventDefault();
    setErr("");
    if (!chosenItems.length) return setErr("Select at least one job first.");
    if (form.customer_name.trim().length < 2) return setErr("Please enter your name.");
    if (form.phone.replace(/\D/g, "").length < 10) return setErr("Please enter a valid phone number.");
    if (form.postcode.trim().length < 3) return setErr("Please enter your postcode.");

    if (previewConfig) {
      setDone({ lead_id: "demo_preview", total_price: total });
      return;
    }

    setSubmitting(true);
    try {
      const { data } = await api.post(`/public/widget/${widgetId}/leads`, {
        ...form,
        selected_items: chosenItems,
      });
      setDone(data);
    } catch (ex) {
      setErr(ex?.response?.data?.detail || "Could not submit quote — please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-50 p-4 sm:p-6 flex items-center justify-center">
      <div className="w-full max-w-2xl rounded-3xl border border-white/15 bg-zinc-900/90 p-6 sm:p-8 shadow-2xl">
        <div className="flex items-center justify-between gap-3 border-b border-white/10 pb-4">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-zinc-400">
              {config.business_name}
            </p>
            <h2 className="text-2xl sm:text-3xl font-black tracking-tight mt-1">{config.title}</h2>
            {config.subtitle && <p className="text-sm text-zinc-400 mt-1">{config.subtitle}</p>}
          </div>
          <span
            style={{ backgroundColor: accent }}
            className="w-10 h-10 rounded-2xl text-black grid place-items-center shrink-0"
          >
            <Zap className="w-5 h-5" />
          </span>
        </div>

        {done ? (
          <div className="py-10 text-center space-y-4">
            <div
              style={{ backgroundColor: accent }}
              className="w-14 h-14 rounded-full text-black grid place-items-center mx-auto"
            >
              <Check className="w-7 h-7" />
            </div>
            <h3 className="text-2xl font-black">Quote Locked In — {gbp(done.total_price)}</h3>
            <p className="text-sm text-zinc-400 max-w-md mx-auto">
              Thanks {form.customer_name}! {config.business_name} has received your request (Ref:{" "}
              <span className="font-mono text-zinc-200">{done.lead_id}</span>) and will be in touch shortly.
            </p>
            <button
              type="button"
              onClick={() => {
                setDone(null);
                setForm({ customer_name: "", phone: "", postcode: "", notes: "" });
              }}
              className="mt-2 rounded-full border border-white/20 px-5 py-2 text-xs font-mono uppercase tracking-wider hover:bg-white/10"
            >
              Price another job
            </button>
          </div>
        ) : (
          <form onSubmit={submit} className="mt-6 space-y-6">
            <div className="grid sm:grid-cols-2 gap-3">
              {items.map((it) => {
                const on = selected.has(it.id);
                return (
                  <button
                    key={it.id}
                    type="button"
                    onClick={() => toggle(it.id)}
                    style={on ? { borderColor: accent, backgroundColor: `${accent}18` } : {}}
                    className={`rounded-2xl border p-4 text-left transition-all flex items-center justify-between gap-3 ${
                      on ? "text-white" : "border-white/10 bg-white/[0.02] text-zinc-300 hover:border-white/30"
                    }`}
                  >
                    <div className="min-w-0">
                      {it.code && (
                        <span className="font-mono text-[10px] uppercase tracking-wider text-zinc-400 block">
                          {it.code}
                        </span>
                      )}
                      <span className="font-semibold text-sm block truncate">{it.label}</span>
                    </div>
                    <span className="font-mono font-bold text-sm shrink-0">{gbp(it.price)}</span>
                  </button>
                );
              })}
            </div>

            <div className="rounded-2xl border border-white/10 bg-black/40 p-4 flex items-center justify-between">
              <div>
                <p className="font-mono text-[11px] uppercase tracking-wider text-zinc-400">
                  Instant guide price · {chosenItems.length} {chosenItems.length === 1 ? "job" : "jobs"}
                </p>
                <p className="text-xs text-zinc-500 mt-0.5">No obligation · Final price confirmed before work starts</p>
              </div>
              <p style={{ color: accent }} className="text-3xl sm:text-4xl font-black font-mono">
                {gbp(total)}
              </p>
            </div>

            <div className="grid sm:grid-cols-3 gap-3">
              <input
                placeholder="Your name"
                value={form.customer_name}
                onChange={(e) => setForm({ ...form, customer_name: e.target.value })}
                className="rounded-xl border border-white/15 bg-black/40 px-3.5 py-2.5 text-sm outline-none focus:border-white/50"
              />
              <input
                type="tel"
                placeholder="Phone number"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="rounded-xl border border-white/15 bg-black/40 px-3.5 py-2.5 text-sm outline-none focus:border-white/50"
              />
              <input
                placeholder="Postcode"
                value={form.postcode}
                onChange={(e) => setForm({ ...form, postcode: e.target.value })}
                className="rounded-xl border border-white/15 bg-black/40 px-3.5 py-2.5 text-sm outline-none focus:border-white/50"
              />
            </div>

            <input
              placeholder="Optional notes (property type, preferred day…)"
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              className="w-full rounded-xl border border-white/15 bg-black/40 px-3.5 py-2.5 text-sm outline-none focus:border-white/50"
            />

            {err && <p className="text-xs font-mono text-red-400">{err}</p>}

            <button
              type="submit"
              disabled={submitting}
              style={{ backgroundColor: accent }}
              className="w-full rounded-full py-3.5 font-black uppercase tracking-wider text-sm text-black hover:opacity-90 transition-opacity disabled:opacity-50"
            >
              {submitting ? "Sending quote…" : `${config.cta_label || "Lock in this quote"} · ${gbp(total)}`}
            </button>

            <p className="flex items-center justify-center gap-1.5 text-[11px] text-zinc-500 font-mono">
              <ShieldCheck className="w-3.5 h-3.5" /> Powered by QuotePanel
            </p>
          </form>
        )}
      </div>
    </div>
  );
}
