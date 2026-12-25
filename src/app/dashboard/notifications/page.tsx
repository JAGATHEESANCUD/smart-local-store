'use client';

import React from 'react';
import Link from 'next/link';
import { Bell, CheckCheck } from 'lucide-react';
import { DashboardShell } from '@/components/layout/DashboardShell';
import { useNearSave } from '@/components/providers/NearSaveProvider';
import { cn, formatDateTime } from '@/lib/utils';

export default function NotificationsPage() {
  const { notifications, markNotificationRead, markAllNotificationsRead } = useNearSave();

  return (
    <DashboardShell
      title="அறிவிப்புகள்"
      subtitle="காலாவதி எச்சரிக்கைகள், முன்பதிவு கோரிக்கைகள் மற்றும் தள்ளுபடி அறிவிப்புகள்"
      action={
        <button onClick={markAllNotificationsRead} className="btn-secondary py-2 px-3.5 text-xs">
          <CheckCheck className="h-3.5 w-3.5" /> அனைத்தையும் படித்ததாகக் குறி
        </button>
      }
    >
      <div className="max-w-3xl space-y-3">
        {notifications.map((n) => (
          <div
            key={n.id}
            onClick={() => markNotificationRead(n.id)}
            className={cn(
              'card-surface p-4 flex items-start gap-3.5 cursor-pointer transition hover:border-brand-300 dark:hover:border-brand-500',
              !n.isRead && 'bg-brand-50/40 dark:bg-brand-950/35 border-brand-200 dark:border-brand-800'
            )}
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-100 dark:bg-brand-500/20 text-brand-700 dark:text-limeaccent-300 mt-0.5">
              <Bell className="h-4 w-4" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-start justify-between gap-2">
                <p className="text-sm font-bold text-navy-900 dark:text-white">{n.title}</p>
                {!n.isRead && (
                  <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-brand-600 dark:bg-limeaccent-400" />
                )}
              </div>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                {n.message}
              </p>
              <div className="mt-2 flex items-center gap-4 text-[11px] text-slate-400">
                <span>{formatDateTime(n.createdAt)}</span>
                <span className="uppercase font-semibold">{n.channel}</span>
                {n.link && (
                  <Link
                    href={n.link}
                    className="font-semibold text-brand-600 dark:text-limeaccent-400 hover:underline"
                    onClick={(e) => e.stopPropagation()}
                  >
                    திறக்க →
                  </Link>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    </DashboardShell>
  );
}
