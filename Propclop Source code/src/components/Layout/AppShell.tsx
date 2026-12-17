import React, { Suspense } from 'react';
import { Sidebar } from './Sidebar';
import { TopBar } from './TopBar';
import { MobileNav } from './MobileNav';

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen bg-gray-50">
      <Sidebar />
      <div className="flex-1 flex flex-col">
        <TopBar />
        <main id="main" className="flex-1 p-4 md:p-6 pb-20 md:pb-6">
          {/* Keeps the sidebar and top bar on screen while the next page's code loads. */}
          <Suspense fallback={<p className="text-sm text-gray-400">Loading...</p>}>{children}</Suspense>
        </main>
      </div>
      <MobileNav />
    </div>
  );
}
