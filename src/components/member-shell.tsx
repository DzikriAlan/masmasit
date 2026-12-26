'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { ArrowLeft, Briefcase, Globe, Home, LogOut, Menu, MessageCircle, Settings, Users } from 'lucide-react';

import { useAuth } from '@/components/auth-provider';
import { SECTIONS } from '@/components/dashboard-shell';
import { useLang } from '@/components/language-provider';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { MessagesUnreadBadge } from '@/features/messages/components/MessagesUnreadBadge';
import { cn } from '@/shared/lib/utils';

/* Signed-in layout without a top bar or a sidebar. The old sidebar's links are
   shown in the left and right columns of the home page (see HomeFeed); on a phone
   the same links are behind the Menu tab of the bottom bar. */

const TABS = [
  { href: '/app/dashboard', icon: Home, en: 'Home', id: 'Beranda' },
  { href: '/app/directory', icon: Users, en: 'Members', id: 'Member' },
  { href: '/app/jobs', icon: Briefcase, en: 'Jobs', id: 'Lowongan' },
  { href: '/app/pesan', icon: MessageCircle, en: 'Messages', id: 'Pesan' },
] as const;

export function useVisibleSections() {
  const { roles } = useAuth();
  const isAdmin = roles.includes('super_admin') || roles.includes('regional_admin');
  const isCompany = roles.includes('company');
  return SECTIONS.map((g) => ({ ...g, items: g.items.filter((i) => (!i.adminOnly || isAdmin) && (!i.companyOnly || isCompany)) })).filter((g) => g.items.length > 0);
}

export function AccountLinks({ onNavigate }: { onNavigate?: () => void }) {
  const { signOut } = useAuth();
  const { t, lang, toggleLang } = useLang();
  const router = useRouter();
  const row = 'flex w-full items-center gap-3 rounded-md px-2 py-2 text-left text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground';
  return (
    <div>
      <Link href="/app/settings" onClick={onNavigate} className={row}><Settings className="h-4 w-4 text-primary" aria-hidden /> {t('Settings', 'Pengaturan')}</Link>
      <button type="button" onClick={toggleLang} className={row}><Globe className="h-4 w-4 text-primary" aria-hidden /> {lang === 'en' ? 'Bahasa Indonesia' : 'English'}</button>
      <button
        type="button"
        onClick={async () => {
          onNavigate?.();
          await signOut();
          router.push('/');
          router.refresh();
        }}
        className={row}
      >
        <LogOut className="h-4 w-4 text-primary" aria-hidden /> {t('Sign out', 'Keluar')}
      </button>
    </div>
  );
}

function MobileMenu() {
  const { t } = useLang();
  const [open, setOpen] = useState(false);
  const sections = useVisibleSections();
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <button type="button" aria-label={t('Open menu', 'Buka menu')} className="flex flex-col items-center gap-0.5 py-2 text-[10px] text-muted-foreground"><Menu className="h-5 w-5" aria-hidden />{t('Menu', 'Menu')}</button>
      </SheetTrigger>
      <SheetContent side="right" className="w-[18rem] max-w-[88vw] overflow-y-auto p-4">
        <SheetHeader className="mb-2 text-left"><SheetTitle>{t('Explore', 'Jelajahi')}</SheetTitle></SheetHeader>
        {sections.map((g) => (
          <nav key={g.key} aria-label={t(g.labelEn, g.labelId)} className="mb-4">
            <p className="px-2 pb-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">{t(g.labelEn, g.labelId)}</p>
            {g.items.map((i) => (
              <Link key={i.href} href={i.href} onClick={() => setOpen(false)} className="flex items-center gap-3 rounded-md px-2 py-2 text-sm hover:bg-muted">
                <i.icon className="h-4 w-4 text-primary" aria-hidden /> {t(i.labelEn, i.labelId)}
              </Link>
            ))}
          </nav>
        ))}
        <AccountLinks onNavigate={() => setOpen(false)} />
      </SheetContent>
    </Sheet>
  );
}

export function MemberShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { t } = useLang();
  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);
  const onHome = pathname === '/app/dashboard';

  // Dialogs, sheets and popovers portal to <body>, outside `.dashboard-page`;
  // this class gives them the signed-in pages' type and radius too (as before).
  useEffect(() => {
    document.body.classList.add('dashboard-body');
    return () => document.body.classList.remove('dashboard-body');
  }, []);

  return (
    <div className="dashboard-page member-shell flex min-h-svh flex-col bg-background text-foreground">
      {/* No top bar and no sidebar. The navigation lives on the home page, in its left
          and right columns. Other pages only get a way back there. */}
      {!onHome && (
        <div className="mx-auto w-full max-w-7xl px-4 pt-4 sm:px-6 lg:px-8">
          <Link href="/app/dashboard" className="inline-flex items-center gap-1.5 rounded-md border border-border bg-card px-2.5 py-1 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground">
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden /> {t('Home', 'Beranda')}
          </Link>
        </div>
      )}

      <main className="flex-1 pb-16 md:pb-0">{children}</main>

      {/* phone: tabs at the bottom; Menu opens every link of the old sidebar */}
      <nav aria-label={t('Main', 'Utama')} className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-border bg-card md:hidden">
        {TABS.map((tab) => {
          const active = isActive(tab.href);
          return (
            <Link key={tab.href} href={tab.href} aria-current={active ? 'page' : undefined} className={cn('flex flex-col items-center gap-0.5 py-2 text-[10px]', active ? 'text-primary' : 'text-muted-foreground')}>
              <span className="relative"><tab.icon className="h-5 w-5" aria-hidden />{tab.href === '/app/pesan' && <MessagesUnreadBadge className="absolute -right-2.5 -top-1.5" />}</span>
              {t(tab.en, tab.id)}
            </Link>
          );
        })}
        <MobileMenu />
      </nav>
    </div>
  );
}
