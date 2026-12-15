"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";

export function FinalCTASection() {
  return (
    <section className="bg-white px-4 py-8">
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#372979] via-purple to-[#7c3aed] px-6 py-8 shadow-xl font-heading">
        {/* Decorative glows */}
        <div className="pointer-events-none absolute -left-12 -top-12 h-6 w-6 rounded-full bg-white/10 blur-2xl" />
        <div className="pointer-events-none absolute -bottom-8 right-8 h-6 w-6 rounded-full bg-white/10 blur-2xl" />

        <div className="relative flex flex-col items-center gap-4 lg:flex-row lg:justify-between lg:text-left">
          <div className="text-center lg:text-left">
            <h2 className="mb-2 text-2xl font-bold tracking-tight text-white sm:text-3xl lg:text-[2.5rem] font-heading">
              Ready to Transform Your Customer Relationships?
            </h2>
            <p className="text-sm text-white/80 font-sans-body">
              Join GETVNT today and start turning opportunities into revenue.
            </p>
          </div>

          <Link
            href="/auth/register"
            className="inline-flex items-center gap-2 rounded-full bg-white px-6 py-2.5 text-base font-semibold text-purple shadow-md shadow-black/5 transition-all hover:-translate-y-0.5 hover:shadow-lg font-heading"
          >
            Get Started
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </section>
  );
}