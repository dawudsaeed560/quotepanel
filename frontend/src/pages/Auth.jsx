import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { Zap } from "lucide-react";
import { api } from "../api";

export default function Auth() {
  const nav = useNavigate();
  const [mode, setMode] = useState("signup");
  const [form, setForm] = useState({ business_name: "", email: "", password: "" });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  const submit = async (e) => {
    e.preventDefault();
    setErr("");
    setBusy(true);
    try {
      const endpoint = mode === "signup" ? "/auth/signup" : "/auth/login";
      const { data } = await api.post(endpoint, form);
      if (data?.token) localStorage.setItem("qp_token", data.token);
      nav("/dashboard");
    } catch (ex) {
      setErr(ex?.response?.data?.detail || "Something went wrong.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-50 flex flex-col items-center justify-center p-5">
      <Link to="/" className="flex items-center gap-2 font-black text-xl tracking-tight mb-8">
        <span className="w-8 h-8 rounded-xl bg-yellow-400 text-black grid place-items-center">
          <Zap className="w-4 h-4" />
        </span>
        QuotePanel
      </Link>

      <div className="w-full max-w-md rounded-3xl border border-white/15 bg-zinc-900/80 p-7 sm:p-8">
        <div className="grid grid-cols-2 gap-2 rounded-full bg-black/50 p-1 mb-6">
          {[["signup", "Start Free Trial"], ["login", "Log In"]].map(([k, label]) => (
            <button
              key={k}
              type="button"
              onClick={() => { setMode(k); setErr(""); }}
              className={`rounded-full py-2 text-xs font-mono uppercase tracking-wider transition-colors ${
                mode === k ? "bg-yellow-400 text-black font-bold" : "text-zinc-400 hover:text-white"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <h1 className="text-2xl font-black">
          {mode === "signup" ? "Create your quote widget" : "Welcome back"}
        </h1>
        <p className="text-sm text-zinc-400 mt-1">
          {mode === "signup" ? "14-day free trial · Ready to embed in 60 seconds." : "Log in to edit prices & view incoming quotes."}
        </p>

        <form onSubmit={submit} className="mt-6 space-y-4">
          {mode === "signup" && (
            <div>
              <label className="block font-mono text-[11px] uppercase tracking-wider text-zinc-400 mb-1.5">Business Name</label>
              <input
                required
                placeholder="e.g. Apex Electrical & EV"
                value={form.business_name}
                onChange={(e) => setForm({ ...form, business_name: e.target.value })}
                className="w-full rounded-xl border border-white/15 bg-black/50 px-3.5 py-2.5 text-sm outline-none focus:border-yellow-400"
              />
            </div>
          )}
          <div>
            <label className="block font-mono text-[11px] uppercase tracking-wider text-zinc-400 mb-1.5">Work Email</label>
            <input
              required
              type="email"
              placeholder="you@yourbusiness.co.uk"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="w-full rounded-xl border border-white/15 bg-black/50 px-3.5 py-2.5 text-sm outline-none focus:border-yellow-400"
            />
          </div>
          <div>
            <label className="block font-mono text-[11px] uppercase tracking-wider text-zinc-400 mb-1.5">Password</label>
            <input
              required
              type="password"
              placeholder="Min 6 characters"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              className="w-full rounded-xl border border-white/15 bg-black/50 px-3.5 py-2.5 text-sm outline-none focus:border-yellow-400"
            />
          </div>

          {err && <p className="text-xs font-mono text-red-400">{err}</p>}

          <button
            type="submit"
            disabled={busy}
            className="w-full rounded-full bg-yellow-400 py-3 font-black uppercase tracking-wider text-sm text-black hover:bg-yellow-300 transition-colors disabled:opacity-50"
          >
            {busy ? "Please wait…" : mode === "signup" ? "Create My Widget" : "Log In"}
          </button>
        </form>
      </div>
    </div>
  );
}
