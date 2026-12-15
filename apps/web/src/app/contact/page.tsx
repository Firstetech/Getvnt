export const metadata = {
  title: {
    default: "GETVNT - Contact",
    description:
      "Get in touch with the GETVNT team. We'd love to hear from you.",
  },
  generator: "GETVNT MVP",
};

export const dynamic = "force-dynamic";
export const revalidate = 0;

import { PageShell } from "@/components/landing/PageShell";

export default function ContactPage() {
  return (
    <PageShell><div className="min-h-screen bg-background text-foreground py-12">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-16">
          <div className="mb-4 inline-flex items-center justify-center rounded-full bg-purple/10 px-4 py-1.5 text-sm font-semibold text-purple shadow-sm font-heading">
            Get in Touch
          </div>
          <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold tracking-tight text-slate-900 font-heading">
            Contact Us
          </h1>
          <p className="mt-4 text-lg text-slate-500 font-sans-body leading-relaxed">
            Have questions? Want a demo? Let's talk. Fill out the form below and we'll get back to you within 24 hours.
          </p>
        </div>

        <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
          <div className="rounded-2xl bg-white p-6 border border-slate-200 shadow-sm">
            <h2 className="text-xl font-semibold text-slate-900 font-heading mb-4">
              Send a Message
            </h2>
            <form className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700">
                  Name
                </label>
                <input
                  type="text"
                  className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-600 shadow-sm focus:border-purple focus:ring-purple focus:shadow-outline"
                  placeholder="Your name"
                />
              </div>
              <div className="flex items-center gap-2">
                <label className="block text-sm font-medium text-slate-700 w-full/shrink">
                  Email
                </label>
                <input
                  type="email"
                  className="w-full rounded-md border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-600 shadow-sm focus:border-purple focus:ring-purple focus:shadow-outline"
                  placeholder="your@email.com"
                />
              </div>
              <div className="w-full">
                <label className="block text-sm font-medium text-slate-700">
                  Message
                </label>
                <textarea
                  rows={5}
                  className="w-full rounded-md border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-600 shadow-sm focus:border-purple focus:ring-purple focus:shadow-outline"
                  placeholder="Your message"
                ></textarea>
              </div>
              <div className="mt-4">
                <button
                  type="submit"
                  className="w-full rounded-md bg-purple px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-purple/90 transition-colors"
                >
                  Send Message
                </button>
              </div>
            </form>
          </div>

          <div className="rounded-2xl bg-white p-6 border border-slate-200 shadow-sm">
            <h2 className="text-xl font-semibold text-slate-900 font-heading mb-4">
              Quick Links
            </h2>
            <ul className="space-y-3">
              <li className="mb-2">
                <a href="/features" className="text-slate-500 hover:text-purple transition-colors">
                  Features
                </a>
              </li>
              <li className="mb-2">
                <a href="/crm" className="text-slate-500 hover:text-purple transition-colors">
                  CRM
                </a>
              </li>
              <li className="mb-2">
                <a href="/pricing" className="text-slate-500 hover:text-purple transition-colors">
                  Pricing
                </a>
              </li>
              <li className="mb-2">
                <a href="/company" className="text-slate-500 hover:text-purple transition-colors">
                  Company
                </a>
              </li>
              <li className="mb-2">
                <a href="/blog" className="text-slate-500 hover:text-purple transition-colors">
                  Blog
                </a>
              </li>
              <li className="mb-2">
                <a href="/contact" className="text-slate-500 hover:text-purple transition-colors">
                  Contact
                </a>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </div></PageShell>
  );
}