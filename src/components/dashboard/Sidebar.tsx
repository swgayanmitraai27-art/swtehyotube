'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { 
  LayoutDashboard, 
  MessageSquareReply, 
  Bot, 
  Sliders, 
  CreditCard, 
  Youtube, 
  Sparkles,
  Zap,
  ExternalLink,
  CalendarClock
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';

export default function Sidebar() {
  const pathname = usePathname();
  const { profile } = useAuth();

  const isUnlimited = Boolean(profile?.unlimitedCredits || profile?.plan === 'custom_bulk');

  const navigation = [
    { name: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
    { name: 'Auto Video Scheduler', href: '/dashboard/scheduler', icon: CalendarClock, badge: 'NEW' },
    { name: 'AI Playground', href: '/dashboard/playground', icon: Sparkles },
    { name: 'Live Comments', href: '/dashboard/comments', icon: MessageSquareReply, badge: 'Copilot' },
    { name: 'Auto-Pilot Rules', href: '/dashboard/auto-pilot', icon: Bot, badge: profile?.autoPilotEnabled ? 'ON' : 'OFF' },
    { name: 'AI Persona & Tone', href: '/dashboard/settings', icon: Sliders },
    { name: 'Billing & Credits', href: '/dashboard/billing', icon: CreditCard, badge: isUnlimited ? '∞' : `${profile?.credits ?? 0} cr` },
  ];

  return (
    <aside className="w-64 border-r border-zinc-800 bg-zinc-950 flex flex-col justify-between shrink-0 min-h-screen">
      <div>
        {/* Logo Section */}
        <div className="h-16 px-6 border-b border-zinc-800 flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-zinc-900 border border-zinc-800 flex items-center justify-center overflow-hidden shrink-0">
            <img src="/logo.png" alt="SW OmniVerse Logo" className="w-full h-full object-cover" />
          </div>
          <div>
            <h1 className="font-bold text-sm text-white leading-tight">SW OmniVerse</h1>
            <p className="text-[10px] text-zinc-400">YouTube AutoReply Studio</p>
          </div>
        </div>

        {/* Navigation Items */}
        <div className="p-3 space-y-1">
          {navigation.map((item) => {
            const isActive = pathname === item.href;
            const Icon = item.icon;
            return (
              <Link
                key={item.name}
                href={item.href}
                className={`flex items-center justify-between px-3.5 py-2.5 rounded-lg text-sm font-medium transition-all ${
                  isActive
                    ? 'bg-rose-600/10 text-rose-500 border border-rose-500/20 shadow-sm'
                    : 'text-zinc-400 hover:text-zinc-100 hover:bg-zinc-900/60'
                }`}
              >
                <div className="flex items-center gap-3">
                  <Icon className={`w-4 h-4 ${isActive ? 'text-rose-500' : 'text-zinc-400'}`} />
                  <span>{item.name}</span>
                </div>
                {item.badge && (
                  <span
                    className={`text-[10px] px-2 py-0.5 rounded-full font-semibold ${
                      item.badge === 'ON'
                        ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                        : isActive
                        ? 'bg-rose-500/20 text-rose-300'
                        : 'bg-zinc-800 text-zinc-400'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </Link>
            );
          })}
        </div>

        {/* Free Tools Section */}
        <div className="px-3 pt-2">
          <div className="px-3 py-1 text-[11px] font-bold text-zinc-500 uppercase tracking-wider">
            Free Creator Tools
          </div>
          <div className="space-y-0.5 mt-1">
            <Link
              href="/tools/giveaway-picker"
              className="flex items-center justify-between px-3.5 py-2 rounded-lg text-xs font-medium text-zinc-400 hover:text-zinc-100 hover:bg-zinc-900/60 transition-all"
            >
              <span>🎁 Giveaway Picker</span>
              <span className="text-[9px] bg-rose-500/20 text-rose-300 px-1.5 py-0.5 rounded">FREE</span>
            </Link>
            <Link
              href="/tools/export-comments"
              className="flex items-center justify-between px-3.5 py-2 rounded-lg text-xs font-medium text-zinc-400 hover:text-zinc-100 hover:bg-zinc-900/60 transition-all"
            >
              <span>📊 Export to CSV</span>
              <span className="text-[9px] bg-emerald-500/20 text-emerald-300 px-1.5 py-0.5 rounded">FREE</span>
            </Link>
            <Link
              href="/tools/comment-audit"
              className="flex items-center justify-between px-3.5 py-2 rounded-lg text-xs font-medium text-zinc-400 hover:text-zinc-100 hover:bg-zinc-900/60 transition-all"
            >
              <span>🛡️ Comment Audit</span>
              <span className="text-[9px] bg-blue-500/20 text-blue-300 px-1.5 py-0.5 rounded">FREE</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Pro Plan Status Card */}
      <div className="p-4 m-3 rounded-xl bg-gradient-to-br from-zinc-900 to-zinc-900/40 border border-zinc-800/80">
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-semibold text-zinc-300 flex items-center gap-1.5">
            <Zap className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
            {profile?.plan === 'growth' || profile?.plan === 'premium' ? 'Growth Plan' : profile?.plan === 'starter' ? 'Starter Plan' : profile?.plan === 'pro' || profile?.plan === 'enterprise' ? 'Pro Plan' : profile?.plan === 'custom_bulk' ? 'VIP Enterprise' : '🎁 7-Day Free Trial'}
          </span>
          <span className="text-[10px] text-zinc-500">
            {isUnlimited ? '∞ Unlimited' : `${profile?.credits || 0} Credits Left`}
          </span>
        </div>
        <div className="w-full bg-zinc-800 h-1.5 rounded-full overflow-hidden mb-3">
          <div
            className="bg-rose-500 h-full rounded-full transition-all duration-500"
            style={{ width: `${isUnlimited ? 100 : Math.min(100, ((profile?.credits || 0) / 500) * 100)}%` }}
          />
        </div>
        <Link
          href="/dashboard/billing"
          className="w-full flex items-center justify-center gap-1.5 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-semibold transition-colors"
        >
          <Sparkles className="w-3 h-3 text-rose-400" />
          Upgrade / Top Up Plans →
        </Link>
      </div>
    </aside>
  );
}
