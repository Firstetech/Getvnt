"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronDown, Star, Check } from "lucide-react";

const testimonials = [
  {
    quote: "GETVNT has completely transformed our lead management. The AI qualification is a game changer.",
    name: "Sarah Johnson",
    role: "CEO, Acme Corp",
    initials: "SJ",
    rating: 5,
    tone: "from-rose-300 to-violet-400",
    answer: "This platform revolutionized how we handle leads with its intelligent AI qualification system. We've seen a 35% increase in qualified leads and our sales cycle is now 40% faster."
  },
  {
    quote: "Pipeline visibility and automation helped us close deals 40% faster. Great platform.",
    name: "Michael Rodriguez",
    role: "Sales Director, TechSolutions",
    initials: "MR",
    rating: 5,
    tone: "from-sky-300 to-indigo-400",
    answer: "The pipeline visualization and automation features have significantly improved our sales efficiency. Our team can now see exactly where each deal is in the process."
  },
  {
    quote: "Enterprise features at a startup price. The integrations saved weeks of setup.",
    name: "Emily Chen",
    role: "Founder, InnovateLab",
    initials: "EC",
    rating: 5,
    tone: "from-emerald-300 to-teal-400",
    answer: "Getting enterprise-grade features at our startup budget was a game-changer for our growth. The ready-made integrations saved us weeks of configuration."
  },
];

const faqs = [
  { question: "What is GETVNT?", answer: "GETVNT is an AI-powered CRM platform for modern sales teams. It helps you capture leads, manage relationships, and close more deals through intelligent automation and real-time insights." },
  { question: "How does AI qualification work?", answer: "Our AI analyzes each lead's behavior, demographic data, and engagement patterns to score and categorize them based on your ideal customer profile. This helps your team focus on high-potential prospects first, increasing conversion rates by up to 40%." },
  { question: "Can I integrate other tools with GETVNT?", answer: "Yes! GETVNT integrates seamlessly with popular tools like Gmail, Slack, Zapier, WhatsApp, and more. You can also use our REST API to connect with any custom tool or platform." },
  { question: "Do you offer a free trial?", answer: "Yes, we offer a 14-day free trial with full access to all features. No credit card required. You can start your trial whenever you're ready." },
  { question: "Is my data secure?", answer: "Absolutely. GETVNT uses enterprise-grade encryption (AES-256) for data at rest and TLS 1.3 for data in transit. We're GDPR compliant and SOC 2 Type II certified." },
];

export function TestimonialsSection() {
  const [activeTestimonial, setActiveTestimonial] = useState(0);
  const [openFaq, setOpenFaq] = useState<number | null>(null);
  const t = testimonials[activeTestimonial];

  return (
    <section className="bg-white py-24 lg:py-32">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Desktop: two-column layout */}
        <div className="grid items-start gap-12 lg:grid-cols-[1fr_1fr]">
          {/* Left: Testimonials */}
          <div className="space-y-6">
            <div>
              <div className="mb-4 inline-flex items-center justify-center rounded-full bg-purple/10 px-4 py-1.5 text-sm font-semibold text-purple shadow-sm font-heading">
                What Our Users Say
              </div>
              <h3 className="text-2xl font-bold text-slate-900 sm:text-3xl font-heading">
                Trusted by Thousands
              </h3>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex items-start gap-4">
                <div className={`flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-gradient-to-br ${t.tone} text-sm font-bold text-white shadow-sm font-heading`}>
                  {t.initials}
                </div>
                <div className="flex-1">
                  <div className="mb-2 flex items-center gap-0.5">
                    {[...Array(t.rating)].map((_, i) => (
                      <Star key={i} className="h-3.5 w-3.5 fill-current text-amber-400" />
                    ))}
                  </div>
                  <p className="mb-3 text-sm leading-relaxed text-slate-700 font-sans-body">
                    "{t.quote}"
                  </p>
                  <p className="text-xs font-medium text-slate-900 font-heading">{t.name}</p>
                  <p className="text-xs text-slate-400 font-sans-body">{t.role}</p>
                </div>
              </div>
            </div>

            <div className="flex gap-2">
              {testimonials.map((_, i) => (
                <button
                  key={i}
                  onClick={() => setActiveTestimonial(i)}
                  className={`h-2 w-2 rounded-full transition-all ${
                    i === activeTestimonial ? "w-8 bg-purple" : "bg-slate-200"
                  }`}
                  aria-label={`Testimonial ${i + 1}`}
                />
              ))}
            </div>
          </div>

          {/* Right: FAQ */}
          <div className="divide-y divide-slate-100">
            <h3 className="mb-4 text-xl font-bold text-slate-900 font-heading">
              Frequently Asked Questions
            </h3>
            <div className="space-y-1">
              {faqs.map((faq, i) => (
                <div key={faq.question} className="border-b border-slate-100 pb-2 last:border-b-0 last:pb-0">
                  <button
                    onClick={() => setOpenFaq(openFaq === i ? -1 : i)}
                    className="flex w-full items-center justify-between gap-2 text-left text-sm font-medium text-slate-700 hover:text-purple transition-colors font-heading"
                  >
                    <span>{faq.question}</span>
                    {openFaq === i ? (
                      <ChevronDown className="h-4 w-4 text-slate-400 transition-transform" />
                    ) : (
                      <ChevronDown className="h-4 w-4 text-slate-400 transition-transform -rotate-180" />
                    )}
                  </button>
                  {openFaq === i && (
                    <p className="mt-2 text-sm text-slate-500 font-sans-body">{faq.answer}</p>
                  )}
                </div>
              ))}
            </div>
            <div className="mt-6">
              <a
                href="mailto:support@getvnt.com"
                className="inline-flex items-center gap-2 text-sm font-semibold text-purple hover:underline font-heading"
              >
                <Check className="h-4 w-4" />
                Contact Support
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}