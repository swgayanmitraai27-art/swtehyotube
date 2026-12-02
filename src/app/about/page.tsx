import React from 'react';
import Link from 'next/link';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { COMPANY_INFO } from '@/lib/constants';
import {
  ArrowLeft,
  Building2,
  Code2,
  Smartphone,
  Sparkles,
  ShieldCheck,
  MapPin,
  Phone,
  Mail,
  ArrowRight,
} from 'lucide-react';

export const metadata = {
  title: 'About Us | SW OmniVerse',
  description:
    'SW OmniVerse is a software and mobile application development company building modern web platforms, Android/iOS mobile applications, and AI automation tools.',
};

export default function AboutPage() {
  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 flex flex-col selection:bg-rose-500 selection:text-white">
      <Navbar />

      <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 flex-1 w-full">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs text-zinc-400 hover:text-white mb-8 transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Back to Home
        </Link>

        <div className="bg-zinc-900/60 border border-zinc-800 rounded-3xl p-6 sm:p-10 shadow-2xl space-y-8">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-rose-600/10 text-rose-500 border border-rose-500/20 flex items-center justify-center shrink-0">
              <Building2 className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-2xl sm:text-4xl font-black text-white">About {COMPANY_INFO.name}</h1>
              <p className="text-xs sm:text-sm text-rose-400 font-semibold mt-1">
                {COMPANY_INFO.description}
              </p>
            </div>
          </div>

          <section className="space-y-4 text-sm text-zinc-300 leading-relaxed">
            <p>
              <strong className="text-white">{COMPANY_INFO.name}</strong> is a software and mobile application development company based in Uttar Pradesh, India. We design, engineer, and publish scalable SaaS web platforms, Android and cross-platform mobile applications, and AI-powered productivity tools for creators, educators, and digital businesses.
            </p>
            <p>
              Our flagship web platform and developer ecosystem combine reliable cloud engineering, clean user interfaces, and responsible API integrations to help digital creators and organizations automate workflows, engage communities, and deliver high-quality mobile experiences.
            </p>
          </section>

          <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-5 rounded-2xl bg-zinc-950 border border-zinc-800 space-y-2">
              <div className="w-10 h-10 rounded-xl bg-rose-500/10 text-rose-400 flex items-center justify-center">
                <Smartphone className="w-5 h-5" />
              </div>
              <h2 className="text-base font-bold text-white">Mobile Application Development</h2>
              <p className="text-xs text-zinc-400 leading-relaxed">
                End-to-end Android and mobile app engineering focused on performance, security, and intuitive user experiences on Google Play.
              </p>
            </div>

            <div className="p-5 rounded-2xl bg-zinc-950 border border-zinc-800 space-y-2">
              <div className="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-400 flex items-center justify-center">
                <Code2 className="w-5 h-5" />
              </div>
              <h2 className="text-base font-bold text-white">SaaS &amp; Cloud Software</h2>
              <p className="text-xs text-zinc-400 leading-relaxed">
                Modern full-stack web applications, API integrations, and cloud automation tools built for high availability and scale.
              </p>
            </div>

            <div className="p-5 rounded-2xl bg-zinc-950 border border-zinc-800 space-y-2">
              <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center">
                <Sparkles className="w-5 h-5" />
              </div>
              <h2 className="text-base font-bold text-white">AI-Powered Creator Tools</h2>
              <p className="text-xs text-zinc-400 leading-relaxed">
                Intelligent multilingual comment management, analytics, and community moderation software powered by Google AI.
              </p>
            </div>
          </section>

          <section className="p-6 rounded-2xl bg-zinc-950 border border-zinc-800 space-y-3">
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-emerald-400" />
              Registered Organization Details
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs text-zinc-300">
              <p className="flex items-start gap-2">
                <Building2 className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                <span>
                  <strong className="text-white block">Company Name</strong>
                  {COMPANY_INFO.name}
                </span>
              </p>
              <p className="flex items-start gap-2">
                <MapPin className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                <span>
                  <strong className="text-white block">Registered Address</strong>
                  {COMPANY_INFO.address}
                </span>
              </p>
              <p className="flex items-start gap-2">
                <Phone className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                <span>
                  <strong className="text-white block">Phone</strong>
                  <a href={COMPANY_INFO.phoneHref} className="text-rose-400 hover:underline">
                    {COMPANY_INFO.phone}
                  </a>
                </span>
              </p>
              <p className="flex items-start gap-2">
                <Mail className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                <span>
                  <strong className="text-white block">Official Email</strong>
                  <a href={COMPANY_INFO.emailHref} className="text-rose-400 hover:underline break-all">
                    {COMPANY_INFO.email}
                  </a>
                </span>
              </p>
            </div>
          </section>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Link
              href="/contact"
              className="px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold inline-flex items-center gap-2 transition-colors"
            >
              Contact {COMPANY_INFO.name}
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
            <Link
              href="/privacy"
              className="px-5 py-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-semibold transition-colors"
            >
              Read Privacy Policy
            </Link>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
