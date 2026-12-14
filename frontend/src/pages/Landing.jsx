import { Link } from "react-router-dom";
import { ArrowRight, Check, Code2, Sparkles, TrendingUp, Zap } from "lucide-react";
import EmbedWidget from "./EmbedWidget";

const DEMO_CONFIG = {
  business_name: "Apex Electrical & EV (Live Demo)",
  title: "Price it from the panel.",
  subtitle: "Click jobs below to test how your customers get an instant guide price.",
  accent_color: "#facc15",
  cta_label: "Lock in this quote",
  items: [
    { id: "d1", code: "32A", label: "EV charger 7kW install", price: 895 },
    { id: "d2", code: "100A", label: "Consumer unit upgrade", price: 550 },
    { id: "d3", code: "6A", label: "EICR landlord safety report", price: 160 },
    { id: "d4", code: "16A", label: "Extra double socket", price: 95 },
  ],
};

export default function Landing() {
  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-50">
      <header className="max-w-6xl mx-auto px-5 py-6 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2.5 font-black text-xl tracking-tight">
          <span className="w-9 h-9 rounded-xl bg-yellow-400 text-black grid place-items-center">
            <Zap className="w-5 h-5" />
          </span>
          QuotePanel
        </Link>
        <div className="flex items-center gap-3">
          <Link to="/auth" className="text-sm text-zinc-300 hover:text-white px-3 py-2">
            Log in
          </Link>
          <Link
            to="/auth"
            className="rounded-full bg-yellow-400 text-black font-black uppercase text-xs tracking-wider px-5 py-2.5 hover:bg-yellow-300 transition-colors"
          >
            Start Free Trial
          </Link>
        </div>
      </header>

      <section className="max-w-6xl mx-auto px-5 pt-12 pb-20 grid lg:grid-cols-2 gap-12 items-center">
        <div>
          <span className="inline-flex items-center gap-2 rounded-full border border-yellow-400/30 bg-yellow-400/10 px-3.5 py-1 font-mono text-xs text-yellow-300">
            <Sparkles className="w-3.5 h-3.5" /> Built for UK Trades &amp; Service Businesses
          </span>
          <h1 className="mt-5 text-4xl sm:text-6xl font-black tracking-tight leading-[1.02]">
            Turn website visitors into <span className="text-yellow-400">booked quotes</span> in 60 seconds.
          </h1>
          <p className="mt-5 text-zinc-400 text-base sm:text-lg leading-relaxed">
            Replace boring “Contact Us” forms with an interactive instant-price calculator. Embed on WordPress, Wix,
            or any website with 1 line of code—and capture high-intent customer leads 24/7.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              to="/auth"
              className="inline-flex items-center gap-2 rounded-full bg-yellow-400 text-black font-black uppercase text-sm tracking-wider px-7 py-4 hover:bg-yellow-300 transition-colors"
            >
              Build Your Widget Free <ArrowRight className="w-4 h-4" />
            </Link>
            <a
              href="#pricing"
              className="inline-flex items-center gap-2 rounded-full border border-white/15 px-7 py-4 font-bold text-sm hover:bg-white/5 transition-colors"
            >
              View Pricing
            </a>
          </div>
          <div className="mt-8 flex flex-wrap gap-6 text-xs font-mono text-zinc-400">
            <span className="flex items-center gap-1.5"><Check className="w-4 h-4 text-yellow-400" /> 14-day free trial</span>
            <span className="flex items-center gap-1.5"><Check className="w-4 h-4 text-yellow-400" /> 1-line iframe embed</span>
            <span className="flex items-center gap-1.5"><Check className="w-4 h-4 text-yellow-400" /> Zero commission fees</span>
          </div>
        </div>

        <div className="rounded-3xl border border-white/10 bg-zinc-900/40 p-2 shadow-2xl">
          <EmbedWidget previewConfig={DEMO_CONFIG} />
        </div>
      </section>

      <section className="max-w-6xl mx-auto px-5 py-16 border-t border-white/10 grid md:grid-cols-3 gap-6">
        {[
          {
            icon: Zap,
            title: "1. Set Your Prices in 60s",
            desc: "Add your services, unit codes, and guide prices inside your dashboard—edit anytime with zero coding.",
          },
          {
            icon: Code2,
            title: "2. Paste 1 Line of Code",
            desc: "Works on WordPress, Wix, Squarespace, Shopify, or custom HTML sites—or share as a direct link on Instagram.",
          },
          {
            icon: TrendingUp,
            title: "3. Capture Hot Leads 24/7",
            desc: "Homeowners lock in their price with their name, UK mobile, and postcode straight into your live lead inbox.",
          },
        ].map(({ icon: Icon, title, desc }) => (
          <div key={title} className="rounded-3xl border border-white/10 bg-zinc-900/50 p-6">
            <span className="w-10 h-10 rounded-2xl bg-yellow-400/15 text-yellow-400 grid place-items-center mb-4">
              <Icon className="w-5 h-5" />
            </span>
            <h3 className="font-black text-lg">{title}</h3>
            <p className="text-sm text-zinc-400 mt-2 leading-relaxed">{desc}</p>
          </div>
        ))}
      </section>

      <section id="pricing" className="max-w-4xl mx-auto px-5 py-20 text-center">
        <p className="font-mono text-xs uppercase tracking-[0.25em] text-yellow-400">Simple Pricing</p>
        <h2 className="mt-3 text-3xl sm:text-5xl font-black">One extra job pays for the whole year.</h2>
        <div className="mt-10 max-w-md mx-auto rounded-3xl border border-yellow-400/40 bg-zinc-900/80 p-8 text-left">
          <span className="rounded-full bg-yellow-400 text-black font-mono text-[10px] font-bold uppercase tracking-wider px-3 py-1">
            Pro Business Plan
          </span>
          <div className="mt-4 flex items-baseline gap-1">
            <span className="text-5xl font-black">£49</span>
            <span className="text-zinc-400 font-mono text-sm">/ month</span>
          </div>
          <p className="text-sm text-zinc-400 mt-2">Start with a 14-day free trial. Cancel anytime in 1 click.</p>
          <ul className="mt-6 space-y-3 text-sm text-zinc-200">
            {[
              "Unlimited customer quote calculations",
              "Real-time lead inbox with phone & postcode capture",
              "Custom brand accent colour & button text",
              "Embed on unlimited pages or share direct quote link",
            ].map((f) => (
              <li key={f} className="flex items-center gap-2.5">
                <Check className="w-4 h-4 text-yellow-400 shrink-0" /> {f}
              </li>
            ))}
          </ul>
          <Link
            to="/auth"
            className="mt-8 block w-full text-center rounded-full bg-yellow-400 text-black font-black uppercase text-sm tracking-wider py-3.5 hover:bg-yellow-300 transition-colors"
          >
            Start 14-Day Free Trial
          </Link>
        </div>
      </section>
    </div>
  );
}
