export const metadata = {
  title: {
    default: "GETVNT - Cookie Policy",
    description: "GETVNT's cookie policy explaining how we use cookies and similar technologies.",
  },
  generator: "GETVNT MVP",
};

export const dynamic = "force-dynamic";
export const revalidate = 0;

import { PageShell } from "@/components/landing/PageShell";

export default function CookiePolicyPage() {
  return (
    <PageShell><div className="min-h-screen bg-background text-foreground py-12">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-16">
          <div className="mb-4 inline-flex items-center justify-center rounded-full bg-purple/10 px-4 py-1.5 text-sm font-semibold text-purple shadow-sm font-heading">
            Cookie Policy
          </div>
          <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold tracking-tight text-slate-900 font-heading">
            Cookie Policy
          </h1>
          <p className="mt-4 text-lg text-slate-500 font-sans-body leading-relaxed">
            This policy explains how GETVNT uses cookies and similar technologies to enhance your experience.
          </p>
        </div>

        <div className="rounded-2xl bg-white p-6 border border-slate-200 shadow-sm">
          <h2 className="text-xl font-semibold text-slate-900 font-heading mb-4">
            What Are Cookies?
          </h2>
          <p className="text-slate-500 font-sans-body">
            Cookies are small text files that are stored on your device when you visit our website.
            They help us remember your preferences and improve your browsing experience.
          </p>
          
          <h2 className="text-xl font-semibold text-slate-900 font-heading mt-6">
            Types of Cookies We Use
          </h2>
          <ul className="list-disc list-inside text-slate-500 font-sans-body">
            <li>Essential cookies: Necessary for the website to function properly.</li>
            <li>Analytics cookies: Help us understand how you use our website to improve performance.</li>
            <li>Functional cookies: Remember your preferences and settings.</li>
          </ul>
          
          <h2 className="text-xl font-semibold text-slate-900 font-heading mt-6">
            How We Use Cookies
          </h2>
          <p className="text-slate-500 font-sans-body">
            We use cookies to:
            <ul className="list-disc list-inside text-slate-500 font-sans-body ml-6 mt-2">
              <li>Enhance your browsing experience</li>
              <li>Analyze website traffic and usage</li>
              <li>Remember your preferences and login information</li>
              <li>Improve our products and services</li>
            </ul>
          </p>
          
          <h2 className="text-xl font-semibold text-slate-900 font-heading mt-6">
            Your Choices
          </h2>
          <p className="text-slate-500 font-sans-body">
            You can control cookies through your browser settings. However, disabling cookies may affect your ability to use certain features of our website.
          </p>
          
          <h2 className="text-xl font-semibold text-slate-900 font-heading mt-6">
            Contact Us
          </h2>
          <p className="text-slate-500 font-sans-body">
            If you have questions about our cookie policy, please contact us at privacy@getvnt.com.
          </p>
        </div>
      </div>
    </div></PageShell>
  );
}