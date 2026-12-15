export const metadata = {
  title: {
    default: "GETVNT - Terms of Service",
    description: "The terms and conditions governing the use of GETVNT services.",
  },
  generator: "GETVNT MVP",
};

export const dynamic = "force-dynamic";
export const revalidate = 0;

import { PageShell } from "@/components/landing/PageShell";

export default function TermsOfServicePage() {
  return (
    <PageShell><div className="min-h-screen bg-background text-foreground py-12">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-16">
          <div className="mb-4 inline-flex items-center justify-center rounded-full bg-purple/10 px-4 py-1.5 text-sm font-semibold text-purple shadow-sm font-heading">
            Terms of Service
          </div>
          <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold tracking-tight text-slate-900 font-heading">
            Terms of Service
          </h1>
          <p className="mt-4 text-lg text-slate-500 font-sans-body leading-relaxed">
            These terms and conditions outline the rules and guidelines for using GETVNT's services.
            By accessing or using GETVNT, you agree to be bound by these terms.
          </p>
        </div>

        <div className="rounded-2xl bg-white p-6 border border-slate-200 shadow-sm">
          <h2 className="text-xl font-semibold text-slate-900 font-heading mb-4">
            Acceptance of Terms
          </h2>
          <p className="text-slate-500 font-sans-body">
            By accessing or using GETVNT's services, you agree to be bound by these terms and conditions.
            If you do not agree with any part of these terms, you must not use our services.
          </p>
          
          <h2 className="text-xl font-semibold text-slate-900 font-heading mt-6">
            Use of Services
          </h2>
          <p className="text-slate-500 font-sans-body">
            You may use GETVNT for lawful purposes only. You agree not to use our services for any illegal or prohibited activities.
          </p>
          
          <h2 className="text-xl font-semibold text-slate-900 font-heading mt-6">
            User Responsibilities
          </h2>
          <p className="text-slate-500 font-sans-body">
            You are responsible for maintaining the security of your account and password.
            You must provide accurate information when registering for an account.
          </p>
          
          <h2 className="text-xl font-semibold text-slate-900 font-heading mt-6">
            Intellectual Property
          </h2>
          <p className="text-slate-500 font-sans-body">
            GETVNT owns or has licensed all rights, title, and interest in and to the content and software provided on this platform.
          </p>
          
          <h2 className="text-xl font-semibold text-slate-900 font-heading mt-6">
            Disclaimer of Warranties
          </h2>
          <p className="text-slate-500 font-sans-body">
            GETVNT provides its services on an "as is" and "as available" basis. We disclaim all warranties, express or implied.
          </p>
          
          <h2 className="text-xl font-semibold text-slate-900 font-heading mt-6">
            Limitation of Liability
          </h2>
          <p className="text-slate-500 font-sans-body">
            GETVNT's total liability to you for any claim related to these terms will not exceed the amount you paid for our services.
          </p>
          
          <h2 className="text-xl font-semibold text-slate-900 font-heading mt-6">
            Termination
          </h2>
          <p className="text-slate-500 font-sans-body">
            We may terminate or suspend your access to our services at any time, with or without cause, and without notice.
          </p>
          
          <h2 className="text-xl font-semibold text-slate-900 font-heading mt-6">
            Governing Law
          </h2>
          <p className="text-slate-500 font-sans-body">
            These terms are governed by the laws of the jurisdiction in which GETVNT operates.
          </p>
          
          <h2 className="text-xl font-semibold text-slate-900 font-heading mt-6">
            Changes to Terms
          </h2>
          <p className="text-slate-500 font-sans-body">
            We may update these terms from time to time. Your continued use of our services constitutes acceptance of any changes.
          </p>
        </div>
      </div>
    </div></PageShell>
  );
}