export const metadata = {
  title: {
    default: "GETVNT - Privacy Policy",
    description: "Our privacy policy detailing how we collect, use, and protect your data.",
  },
  generator: "GETVNT MVP",
};

export const dynamic = "force-dynamic";
export const revalidate = 0;

import { PageShell } from "@/components/landing/PageShell";

export default function PrivacyPolicyPage() {
  return (
    <PageShell><div className="min-h-screen bg-background text-foreground py-12">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-16">
          <div className="mb-4 inline-flex items-center justify-center rounded-full bg-purple/10 px-4 py-1.5 text-sm font-semibold text-purple shadow-sm font-heading">
            Privacy Policy
          </div>
          <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold tracking-tight text-slate-900 font-heading">
            Privacy Policy
          </h1>
          <p className="mt-4 text-lg text-slate-500 font-sans-body leading-relaxed">
            GETVNT is committed to protecting your privacy and handling your personal data with care.
            This policy explains how we collect, use, and protect your information.
          </p>
        </div>

        <div className="rounded-2xl bg-white p-6 border border-slate-200 shadow-sm">
          <h2 className="text-xl font-semibold text-slate-900 font-heading mb-4">
            Overview
          </h2>
          <p className="text-slate-500 font-sans-body leading-relaxed">
            We collect only the data necessary to provide our services and improve your experience.
            We do not sell your personal information to third parties.
          </p>
          
          <h2 className="text-xl font-semibold text-slate-900 font-heading mt-6">
            Data Collection
          </h2>
          <p className="text-slate-500 font-sans-body">
            We collect information you provide directly, such as your name, email, and company details.
            We also collect usage data to help us improve our platform.
          </p>
          
          <h2 className="text-xl font-semibold text-slate-900 font-heading mt-6">
            How We Use Your Data
          </h2>
          <p className="text-slate-500 font-sans-body">
            Your data is used to provide and improve GETVNT's CRM and lead automation services.
            We may also use anonymized data for research and product development.
          </p>
          
          <h2 className="text-xl font-semibold text-slate-900 font-heading mt-6">
            Data Sharing
          </h2>
          <p className="text-slate-500 font-sans-body">
            We do not sell your data. We may share anonymized data for research purposes with our partners.
          </p>
          
          <h2 className="text-xl font-semibold text-slate-900 font-heading mt-6">
            Your Rights
          </h2>
          <p className="text-slate-500 font-sans-body">
            You have the right to access, correct, and delete your personal data.
            You can also export your data at any time.
          </p>
          
          <h2 className="text-xl font-semibold text-slate-900 font-heading mt-6">
            Contact Us
          </h2>
          <p className="text-slate-500 font-sans-body">
            If you have questions about our privacy policy, please contact us at privacy@getvnt.com.
          </p>
        </div>
      </div>
    </div></PageShell>
  );
}