"use client";
export const dynamic = "force-dynamic";

import Link from "next/link";
import { useState } from "react";
import { Shield, Check } from "lucide-react";

const inputCls =
  "w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-purple-500 focus:outline-none focus:ring-2 focus:ring-purple-500/20";
const labelCls = "text-sm font-medium text-slate-800";

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
      <path fill="#4285F4" d="M23.5 12.3c0-.9-.1-1.5-.3-2.2H12v4.5h6.5c-.1 1.1-.8 2.7-2.4 3.8l3.7 2.9c2.2-2.1 3.7-5.1 3.7-9z" />
      <path fill="#34A853" d="M12 24c3.2 0 5.9-1.1 7.9-2.9l-3.7-2.9c-1 .7-2.4 1.2-4.2 1.2-3.2 0-5.9-2.1-6.8-5l-3.9 3C3.3 21.3 7.3 24 12 24z" />
      <path fill="#FBBC05" d="M5.2 14.4c-.2-.7-.4-1.5-.4-2.4s.1-1.7.4-2.4l-3.9-3C.5 8.2 0 10 0 12s.5 3.8 1.3 5.4l3.9-3z" />
      <path fill="#EA4335" d="M12 4.7c1.8 0 3 .8 3.7 1.4l3.3-3.2C17.9 1.1 15.2 0 12 0 7.3 0 3.3 2.7 1.3 6.6l3.9 3c.9-2.8 3.6-4.9 6.8-4.9z" />
    </svg>
  );
}

function MicrosoftIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
      <path fill="#f25022" d="M2 2h9.5v9.5H2z" />
      <path fill="#7fba00" d="M12.5 2H22v9.5h-9.5z" />
      <path fill="#00a4ef" d="M2 12.5h9.5V22H2z" />
      <path fill="#ffb900" d="M12.5 12.5H22V22h-9.5z" />
    </svg>
  );
}

export default function RegisterPage() {
  const [formData, setFormData] = useState({
    fullName: "",
    email: "",
    companyName: "",
    password: "",
  });
  const [loading, setLoading] = useState(false);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    await new Promise((resolve) => setTimeout(resolve, 1500));
    localStorage.setItem(
      "demoUser",
      JSON.stringify({ email: formData.email, role: "owner", company: formData.companyName })
    );
    setLoading(false);
    window.location.href = "/dashboard";
  };

  return (
    <main className="flex min-h-screen bg-white">
      <aside className="relative hidden w-[46%] flex-col justify-between overflow-hidden bg-gradient-to-br from-purple-800 via-purple-600 to-purple-500 p-10 text-white lg:flex xl:p-14">
        <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-white/10" aria-hidden="true" />
        <div className="pointer-events-none absolute -bottom-32 -left-16 h-80 w-80 rounded-full bg-white/10" aria-hidden="true" />
        <Link href="/landing" className="relative flex items-center gap-2 text-xl font-bold tracking-tight">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/15">
            <Shield className="h-5 w-5" aria-hidden="true" />
          </span>
          GETVNT
        </Link>
        <div className="relative max-w-md">
          <h2 className="font-heading text-4xl font-bold leading-tight xl:text-5xl">
            Capture. Manage.
            <br />
            Convert.
          </h2>
          <p className="mt-4 text-purple-100">
            Bring your leads, contacts, deals and sales automation together in one intelligent CRM platform.
          </p>
          <ul className="mt-8 space-y-3 text-purple-50">
            {["Secure & reliable", "Easy to use", "Built for growth"].map((item) => (
              <li key={item} className="flex items-center gap-3">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white/20">
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
                {item}
              </li>
            ))}
          </ul>
        </div>
        <p className="relative text-sm text-purple-200">© 2026 GETVNT. All rights reserved.</p>
      </aside>

      <section className="flex flex-1 flex-col justify-center px-5 py-10 sm:px-10 lg:px-16">
        <div className="mx-auto w-full max-w-[440px]">
          <Link href="/landing" className="mb-8 flex items-center gap-2 text-lg font-bold text-slate-900 lg:hidden">
            <Shield className="h-6 w-6 text-purple-600" aria-hidden="true" /> GETVNT
          </Link>

          <div className="mb-8 rounded-full bg-slate-100 p-1" role="tablist" aria-label="Sign up type">
            <span aria-selected="true" role="tab" className="block w-full rounded-full bg-white px-4 py-2 text-center text-sm font-semibold text-slate-900 shadow-sm">
              Client
            </span>
          </div>

          <h1 className="font-heading text-3xl font-bold tracking-tight text-slate-900">Create your account</h1>
          <p className="mt-2 text-sm text-slate-500">Set up your company in seconds and start managing your customer relationships.</p>

          <form onSubmit={handleSubmit} className="mt-8 space-y-5">
            <div className="space-y-2">
              <label className={labelCls} htmlFor="fullName">Full Name</label>
              <input id="fullName" type="text" placeholder="John Doe" name="fullName" value={formData.fullName} onChange={handleInputChange} required autoComplete="name" className={inputCls} />
            </div>
            <div className="space-y-2">
              <label className={labelCls} htmlFor="email">Email</label>
              <input id="email" type="email" placeholder="you@company.com" name="email" value={formData.email} onChange={handleInputChange} required autoComplete="email" className={inputCls} />
            </div>
            <div className="space-y-2">
              <label className={labelCls} htmlFor="companyName">Company Name</label>
              <input id="companyName" type="text" placeholder="Acme Corp" name="companyName" value={formData.companyName} onChange={handleInputChange} required autoComplete="organization" className={inputCls} />
            </div>
            <div className="space-y-2">
              <label className={labelCls} htmlFor="password">Password</label>
              <input id="password" type="password" placeholder="Create a password" name="password" value={formData.password} onChange={handleInputChange} required autoComplete="new-password" className={inputCls} />
            </div>
            <button
              type="submit" disabled={loading}
              className="w-full rounded-xl bg-purple-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-purple-700 disabled:opacity-50"
            >
              {loading ? "Creating account..." : "Create Account"}
            </button>
          </form>

          <div className="relative my-6">
            <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-slate-200" /></div>
            <div className="relative flex justify-center text-xs uppercase tracking-wide">
              <span className="bg-white px-3 text-slate-400">Or continue with</span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <button type="button" onClick={() => { localStorage.setItem("demoUser", JSON.stringify({ email: formData.email || "you@company.com", role: "owner", company: formData.companyName })); window.location.href = "/dashboard"; }} className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-3 text-sm font-medium text-slate-700 transition hover:bg-slate-50">
              <GoogleIcon /> Google
            </button>
            <button type="button" onClick={() => { localStorage.setItem("demoUser", JSON.stringify({ email: formData.email || "you@company.com", role: "owner", company: formData.companyName })); window.location.href = "/dashboard"; }} className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-3 text-sm font-medium text-slate-700 transition hover:bg-slate-50">
              <MicrosoftIcon /> Microsoft
            </button>
          </div>

          <p className="mt-8 text-center text-sm text-slate-500">
            Already have an account?{" "}
            <Link href="/auth/login" className="font-medium text-purple-600 hover:underline">Sign in</Link>
          </p>
        </div>
      </section>
    </main>
  );
}
