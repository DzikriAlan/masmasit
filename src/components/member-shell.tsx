'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Briefcase, ChevronDown, Globe, Home, LayoutGrid, LogOut, Menu, MessageCircle, Settings, User, Users } from 'lucide-react';

import { useAuth } from '@/components/auth-provider';
import { SECTIONS } from '@/components/dashboard-shell';
import { useLang } from '@/components/language-provider';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { MessagesUnreadBadge } from '@/features/messages/components/MessagesUnreadBadge';
import { NotificationBell } from '@/features/notifications/components/NotificationBell';
import { GlobalSearch } from '@/features/search/components/GlobalSearch';
import { cn } from '@/shared/lib/utils';
import mmitLogo from '@/shared/images/mmit-transparent.png';

/* Signed-in layout: a top bar with the main places as icon tabs (Home, Members,
   Jobs, Messages, Notifications), a wide search box, a "Explore" menu that holds
   everything the old left sidebar linked to, and a "Me" menu. On a phone the
   same tabs sit in a bar at the bottom. No sidebar. */

const TABS = [
  { href: '/app/dashboard', icon: Home, en: 'Home', id: 'Beranda' },
  { href: '/app/directory', icon: Users, en: 'Members', id: 'Member' },
  { href: '/app/jobs', icon: Briefcase, en: 'Jobs', id: 'Lowongan' },
  { href: '/app/pesan', icon: MessageCircle, en: 'Messages', id: 'Pesan' },
] as const;

function useVisibleSections() {
  const { roles } = useAuth();
  const isAdmin = roles.includes('super_admin') || roles.includes('regional_admin');
  const isCompany = roles.includes('company');
  return SECTIONS.map((g) => ({ ...g, items: g.items.filter((i) => (!i.adminOnly || isAdmin) && (!i.companyOnly || isCompany)) })).filter((g) => g.items.length > 0);
}

function ExploreMenu() {
  const { t } = useLang();
  const sections = useVisibleSections();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button type="button" className="flex flex-col items-center gap-0.5 px-3 py-1.5 text-[11px] text-muted-foreground transition-colors hover:text-foreground">
          <LayoutGrid className="h-5 w-5" aria-hidden />
          <span className="flex items-center gap-0.5">{t('Explore', 'Jelajahi')} <ChevronDown className="h-3 w-3" aria-hidden /></span>
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-[min(92vw,620px)] p-3">
        <div className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
          {sections.map((g) => (
            <div key={g.key}>
              <DropdownMenuLabel className="px-2 pb-1 text-[11px] uppercase tracking-wider text-muted-foreground">{t(g.labelEn, g.labelId)}</DropdownMenuLabel>
              {g.items.map((i) => (
                <DropdownMenuItem key={i.href} asChild>
                  <Link href={i.href} className="flex items-center gap-2.5">
                    <i.icon className="h-4 w-4 text-primary" aria-hidden /> {t(i.labelEn, i.labelId)}
                  </Link>
                </DropdownMenuItem>
              ))}
            </div>
          ))}
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function MeMenu() {
  const { user, profile, signOut } = useAuth();
  const { t, lang, toggleLang } = useLang();
  const router = useRouter();
  const name = profile?.full_name || user?.email?.split('@')[0] || '';
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button type="button" className="flex flex-col items-center gap-0.5 px-3 py-1.5 text-[11px] text-muted-foreground transition-colors hover:text-foreground">
          <Avatar className="h-5 w-5">
            <AvatarImage src={profile?.avatar_url ?? undefined} alt="" />
            <AvatarFallback className="text-[9px]">{name.charAt(0).toUpperCase()}</AvatarFallback>
          </Avatar>
          <span className="flex items-center gap-0.5">{t('Me', 'Saya')} <ChevronDown className="h-3 w-3" aria-hidden /></span>
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60">
        <DropdownMenuLabel className="flex flex-col">
          <span className="truncate">{name}</span>
          <span className="truncate text-xs font-normal text-muted-foreground">{user?.email}</span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild><Link href="/app/profile" className="flex items-center gap-2"><User className="h-4 w-4" aria-hidden /> {t('Profile', 'Profil')}</Link></DropdownMenuItem>
        <DropdownMenuItem asChild><Link href="/app/settings" className="flex items-center gap-2"><Settings className="h-4 w-4" aria-hidden /> {t('Settings', 'Pengaturan')}</Link></DropdownMenuItem>
        <DropdownMenuItem onSelect={toggleLang} className="flex items-center gap-2"><Globe className="h-4 w-4" aria-hidden /> {lang === 'en' ? 'Bahasa Indonesia' : 'English'}</DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          onSelect={async () => {
            await signOut();
            router.push('/');
            router.refresh();
          }}
          className="flex items-center gap-2"
        >
          <LogOut className="h-4 w-4" aria-hidden /> {t('Sign out', 'Keluar')}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function MobileMenu() {
  const { t } = useLang();
  const [open, setOpen] = useState(false);
  const sections = useVisibleSections();
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <button type="button" aria-label={t('Open menu', 'Buka menu')} className="flex h-10 w-10 items-center justify-center rounded-md text-foreground/70 hover:bg-muted"><Menu className="h-5 w-5" /></button>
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
        <Link href="/app/settings" onClick={() => setOpen(false)} className="flex items-center gap-3 rounded-md px-2 py-2 text-sm hover:bg-muted">
          <Settings className="h-4 w-4 text-primary" aria-hidden /> {t('Settings', 'Pengaturan')}
        </Link>
      </SheetContent>
    </Sheet>
  );
}

export function MemberShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { t } = useLang();
  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);

  // Dialogs, sheets and popovers portal to <body>, outside `.dashboard-page`;
  // this class gives them the signed-in pages' type and radius too (as before).
  useEffect(() => {
    document.body.classList.add('dashboard-body');
    return () => document.body.classList.remove('dashboard-body');
  }, []);

  return (
    <div className="dashboard-page member-shell flex min-h-svh flex-col bg-background text-foreground">
      <header className="sticky top-0 z-40 border-b border-border bg-card">
        <div className="mx-auto flex h-14 max-w-7xl items-center gap-3 px-4 sm:px-6 lg:px-8">
          <Link href="/app/dashboard" className="flex shrink-0 items-center gap-2" aria-label="MasmasIT">
            <img src={mmitLogo.src} alt="" aria-hidden className="h-6 w-auto" />
            <span className="hidden font-brand text-lg font-extrabold tracking-tight sm:inline">MasmasIT</span>
          </Link>

          <div className="hidden md:block"><GlobalSearch bar /></div>

          <nav aria-label={t('Main', 'Utama')} className="ml-auto hidden items-stretch md:flex">
            {TABS.map((tab) => {
              const active = isActive(tab.href);
              return (
                <Link
                  key={tab.href}
                  href={tab.href}
                  aria-current={active ? 'page' : undefined}
                  className={cn('relative flex flex-col items-center gap-0.5 px-3 py-1.5 text-[11px] transition-colors', active ? 'text-foreground' : 'text-muted-foreground hover:text-foreground')}
                >
                  <span className="relative"><tab.icon className="h-5 w-5" aria-hidden />{tab.href === '/app/pesan' && <MessagesUnreadBadge className="absolute -right-2.5 -top-1.5" />}</span>
                  {t(tab.en, tab.id)}
                  {active && <span className="absolute inset-x-2 -bottom-[7px] h-0.5 bg-foreground" />}
                </Link>
              );
            })}
            <div className="flex flex-col items-center justify-center px-1 text-[11px] text-muted-foreground"><NotificationBell /></div>
            <span aria-hidden className="mx-1 my-2 w-px bg-border" />
            <MeMenu />
            <ExploreMenu />
          </nav>

          {/* phone: search, bell, menu */}
          <div className="ml-auto flex items-center gap-0.5 md:hidden">
            <GlobalSearch />
            <NotificationBell />
            <MobileMenu />
          </div>
        </div>
      </header>

      <main className="flex-1 pb-16 md:pb-0">{children}</main>

      {/* phone: the same tabs at the bottom */}
      <nav aria-label={t('Main', 'Utama')} className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-border bg-card md:hidden">
        {TABS.map((tab) => {
          const active = isActive(tab.href);
          return (
            <Link key={tab.href} href={tab.href} aria-current={active ? 'page' : undefined} className={cn('flex flex-col items-center gap-0.5 py-2 text-[10px]', active ? 'text-primary' : 'text-muted-foreground')}>
              <tab.icon className="h-5 w-5" aria-hidden />
              {t(tab.en, tab.id)}
            </Link>
          );
        })}
        <Link href="/app/profile" aria-current={isActive('/app/profile') ? 'page' : undefined} className={cn('flex flex-col items-center gap-0.5 py-2 text-[10px]', isActive('/app/profile') ? 'text-primary' : 'text-muted-foreground')}>
          <User className="h-5 w-5" aria-hidden />
          {t('Me', 'Saya')}
        </Link>
      </nav>
    </div>
  );
}
