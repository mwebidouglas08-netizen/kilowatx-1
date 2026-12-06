'use client';

import React, { Suspense } from 'react';
import { Inbox as InboxIcon, BellRing, Phone } from 'lucide-react';
import { ClientMessagesInbox } from '@/components/ClientMessagesInbox';

export const dynamic = 'force-dynamic';

export default function InboxPage() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-[#f4f6f1] to-[#eef1e8] py-8 px-4 sm:px-6 lg:px-8">
      {/* Page Header */}
      <div className="max-w-6xl mx-auto mb-6">
        <div className="bg-white rounded-3xl border border-gray-200 shadow-sm p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#1d2817] to-[#3d4b2e] flex items-center justify-center shadow-md">
                <InboxIcon className="w-7 h-7 text-[#c8e2a8]" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">KilowattX Inbox</h1>
                <p className="text-sm text-gray-500 mt-0.5">
                  Your conversations with technicians, live calls, and real-time tracking — all in one place.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-700">
                <BellRing className="w-3.5 h-3.5" />
                Real-time sync
              </div>
              <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-50 border border-blue-200 text-xs font-semibold text-blue-700">
                <Phone className="w-3.5 h-3.5" />
                Voice calls
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Inbox Component */}
      <div className="max-w-6xl mx-auto">
        <Suspense fallback={
          <div className="bg-white rounded-3xl border border-gray-200 shadow-sm p-12 text-center text-gray-400 text-sm">
            Loading your inbox...
          </div>
        }>
          <ClientMessagesInbox />
        </Suspense>
      </div>

      {/* Footer note */}
      <div className="max-w-6xl mx-auto mt-6 text-center">
        <p className="text-xs text-gray-400">
          All messages are delivered in real time. Start a voice call with any technician directly from a conversation.
        </p>
      </div>
    </div>
  );
}
