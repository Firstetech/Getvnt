"use client";

import { useState } from "react";
import { ChevronDown, HelpCircle } from "lucide-react";

const faqs = [
  {
    question: "What is GETVNT?",
    answer:
      "GETVNT is an AI-powered CRM platform designed for modern sales teams. It helps you capture leads, manage relationships, and close more deals through intelligent automation and real-time insights.",
  },
  {
    question: "How does AI qualification work?",
    answer:
      "Our AI analyzes each lead's behavior, demographic data, and engagement patterns to score and categorize them based on your ideal customer profile. This helps your team focus on high-potential prospects first, increasing conversion rates by up to 40%.",
  },
  {
    question: "Can I integrate other tools with GETVNT?",
    answer:
      "Yes! GETVNT integrates seamlessly with popular tools like Gmail, Slack, Zapier, WhatsApp, and more. You can also use our REST API to connect with any custom tool or platform.",
  },
  {
    question: "Do you offer a free trial?",
    answer:
      "Yes, we offer a 14-day free trial with full access to all features. No credit card required. You can start your trial whenever you're ready.",
  },
  {
    question: "Is my data secure?",
    answer:
      "Absolutely. GETVNT uses enterprise-grade encryption (AES-256) for data at rest and TLS 1.3 for data in transit. We're GDPR compliant and SOC 2 Type II certified.",
  },
  {
    question: "Can I cancel my subscription anytime?",
    answer:
      "Yes, you can cancel your subscription at any time from your account settings. You'll continue to have access until the end of your current billing period.",
  },
];

export function FAQSection() {
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  return (
    <section className="py-24 lg:py-32 relative overflow-hidden bg-white">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-16">
          <h3 className="text-3xl md:text-4xl font-bold tracking-tight text-slate-900 mb-6 font-heading">
            Frequently Asked Questions
          </h3>
          <p className="text-base text-slate-500 max-w-2xl mx-auto leading-relaxed font-sans-body">
            Find answers to common questions about GETVNT
          </p>
        </div>

        <div className="space-y-3">
          {faqs.map((faq, idx) => (
            <div
              key={faq.question}
              className="border border-slate-200 rounded-xl bg-white overflow-hidden"
            >
              <button
                className="flex w-full items-center justify-between p-4 text-left font-medium text-slate-900 hover:bg-slate-50 transition-colors font-heading"
                onClick={() => setOpenIndex(idx === openIndex ? null : idx)}
              >
                <span className="flex items-center gap-2">
                  <HelpCircle className="h-4 w-4 text-purple" />
                  {faq.question}
                </span>
                <ChevronDown
                  className={`h-4 w-4 transition-transform ${
                    openIndex === idx ? "rotate-180" : ""
                  }`}
                />
              </button>
              {openIndex === idx && (
                <div className="px-4 pb-4">
                  <p className="text-slate-500 leading-relaxed text-sm font-sans-body">
                    {faq.answer}
                  </p>
                </div>
              )}
            </div>
          ))}
        </div>

        <div className="mt-12 text-center">
          <p className="text-sm text-slate-400 mb-3 font-sans-body">
            Don't find what you're looking for?
          </p>
          <a
            href="mailto:support@getvnt.com"
            className="inline-flex items-center gap-2 text-purple font-medium hover:underline font-heading"
          >
            Contact our support team
          </a>
        </div>
      </div>
    </section>
  );
}