"use client";

const steps = [
  { n: 1, title: "Create Account", desc: "Sign up in minutes." },
  { n: 2, title: "Set Workspace", desc: "Configure your business." },
  { n: 3, title: "Capture Leads", desc: "Let GETVNT do the work." },
  { n: 4, title: "Close Deals", desc: "Grow your revenue." },
];

export function HowItWorksSection() {
  return (
    <section className="bg-white py-24 lg:py-32">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-16 text-center">
          <div className="mb-4 inline-flex items-center justify-center rounded-full bg-purple/10 px-4 py-1.5 text-sm font-semibold text-purple shadow-sm font-heading">
            Simple Process
          </div>
          <h2 className="mb-3 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl lg:text-[2.5rem] font-heading">
            How GETVNT Works
          </h2>
          <p className="mx-auto mb-0 max-w-lg text-lg text-slate-500 font-sans-body">
            Get started in four simple steps that grow with your business.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map((step, i) => (
            <div
              key={step.n}
              className="group flex items-start gap-4 rounded-2xl border border-slate-200 bg-white p-6 transition-all duration-300 hover:-translate-y-1 hover:border-purple/20 hover:shadow-lg"
            >
              <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-purple text-xl font-bold text-white shadow-md shadow-purple/20 transition-shadow group-hover:shadow-lg font-heading">
                {step.n}
              </div>
              <div>
                <h3 className="mb-2 text-base font-semibold text-slate-900 transition-colors group-hover:text-purple font-heading">
                  {step.title}
                </h3>
                <p className="text-sm text-slate-500 font-sans-body">{step.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}