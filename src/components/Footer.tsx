import React from 'react';
import Link from 'next/link';
import { MapPin, Phone, Mail, Building2 } from 'lucide-react';
import { COMPANY_INFO } from '@/lib/constants';

export default function Footer() {
  return (
    <footer className="border-t border-zinc-900 bg-zinc-950 text-xs text-zinc-400 mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {/* Company Brand & Description */}
          <div className="space-y-3">
            <Link href="/" className="inline-flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-zinc-900 border border-zinc-800 flex items-center justify-center overflow-hidden shrink-0">
                <img src="/logo.png" alt="SW OmniVerse Logo" className="w-full h-full object-cover" />
              </div>
              <span className="font-bold text-base text-white tracking-tight">
                {COMPANY_INFO.name}
              </span>
            </Link>
            <p className="text-zinc-400 leading-relaxed max-w-sm">
              {COMPANY_INFO.description}
            </p>
          </div>

          {/* Registered Address & Contact Details */}
          <div className="space-y-2.5">
            <h3 className="text-sm font-bold text-white uppercase tracking-wider">
              Business &amp; Contact Information
            </h3>
            <div className="space-y-2 text-zinc-300">
              <p className="flex items-start gap-2">
                <Building2 className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                <span>
                  <strong className="text-white">Company Name:</strong> {COMPANY_INFO.name}
                </span>
              </p>
              <p className="flex items-start gap-2">
                <MapPin className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                <span>
                  <strong className="text-white">Address:</strong> {COMPANY_INFO.address}
                </span>
              </p>
              <p className="flex items-center gap-2">
                <Phone className="w-4 h-4 text-rose-400 shrink-0" />
                <span>
                  <strong className="text-white">Phone:</strong>{' '}
                  <a href={COMPANY_INFO.phoneHref} className="hover:text-rose-400 transition-colors">
                    {COMPANY_INFO.phone}
                  </a>
                </span>
              </p>
              <p className="flex items-center gap-2">
                <Mail className="w-4 h-4 text-rose-400 shrink-0" />
                <span>
                  <strong className="text-white">Email:</strong>{' '}
                  <a href={COMPANY_INFO.emailHref} className="hover:text-rose-400 transition-colors break-all">
                    {COMPANY_INFO.email}
                  </a>
                </span>
              </p>
            </div>
          </div>

          {/* Mandatory Navigation Links */}
          <div className="space-y-2.5">
            <h3 className="text-sm font-bold text-white uppercase tracking-wider">
              Company &amp; Legal
            </h3>
            <ul className="space-y-2">
              <li>
                <Link href="/about" className="hover:text-rose-400 transition-colors font-medium text-zinc-300">
                  About Us
                </Link>
              </li>
              <li>
                <Link href="/contact" className="hover:text-rose-400 transition-colors font-medium text-zinc-300">
                  Contact Us
                </Link>
              </li>
              <li>
                <Link href="/privacy" className="hover:text-rose-400 transition-colors font-medium text-zinc-300">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link href="/terms" className="hover:text-rose-400 transition-colors font-medium text-zinc-300">
                  Terms of Service
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-zinc-900 flex flex-col sm:flex-row items-center justify-between gap-4 text-zinc-500">
          <p>© {new Date().getFullYear()} {COMPANY_INFO.name}. All rights reserved.</p>
          <div className="flex flex-wrap items-center justify-center gap-5">
            <Link href="/about" className="hover:text-zinc-300 transition-colors">About Us</Link>
            <Link href="/contact" className="hover:text-zinc-300 transition-colors">Contact Us</Link>
            <Link href="/privacy" className="hover:text-zinc-300 transition-colors">Privacy Policy</Link>
            <Link href="/terms" className="hover:text-zinc-300 transition-colors">Terms of Service</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
