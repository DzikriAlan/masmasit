'use client';

import { usePathname } from 'next/navigation';

import { Navbar } from '@/components/navbar';
import { Footer } from '@/components/footer';
import { cn } from '@/shared/lib/utils';

/**
 * One layout for everyone: the top bar, the page, the footer. The left sidebar
 * is gone; every place it linked to is in the top bar's Product, Ecosystem and
 * Discover menus and the user menu (Home, Settings, Profile, Activity, Messages,
 * Admin). `dashboard-shell.tsx` is no longer used.
 */
export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isHome = pathname === '/';
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <Navbar />
      <main className={cn('flex-1', !isHome && 'pt-16')}>{children}</main>
      <Footer />
    </div>
  );
}
