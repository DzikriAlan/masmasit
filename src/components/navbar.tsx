'use client';

import Link from 'next/link';
import { useState, useEffect, useRef } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { Menu, MessageCircle, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useAuth } from '@/components/auth-provider';
import { useLang } from '@/components/language-provider';
import { NotificationBell } from '@/features/notifications/components/NotificationBell';
import { MessagesUnreadBadge } from '@/features/messages/components/MessagesUnreadBadge';
import { GlobalSearch } from '@/features/search/components/GlobalSearch';
import { StableLabel } from '@/components/stable-label';
import { cn } from '@/shared/lib/utils';
import mmitLogo from '@/shared/images/mmit-transparent.png';
import mmitLogoWhite from '@/shared/images/mmitwhite-transparent.png';

/* Header structure is fixed by the PRD: two dropdowns (Product, Ecosystem)
   and two direct links (Discover, Contact Us). No "Home" — the
   wordmark on the left is the way back to the landing page.

   Product groups what a member DOES on the platform (build a team, work,
   show what shipped); Ecosystem is everything else around that — talent,
   business, community. Team Collabs/Jobs/Projects moved here from
   Ecosystem's old "Work" column because Team Collabs is the same
   team-forming idea as Team Builder, and Jobs/Projects are the natural next
   step once a team exists. */

type MenuItem = { href: string; en: string; id: string; descEn: string; descId: string; external?: boolean };
type MenuColumn = { eyebrowEn: string; eyebrowId: string; items: MenuItem[] };

const productColumns: MenuColumn[] = [
  {
    eyebrowEn: 'Build', eyebrowId: 'Bangun',
    items: [
      { href: '/app/team-builder', en: 'Team Builder', id: 'Team Builder', descEn: 'Assemble a team, roles graded automatically', descId: 'Susun tim, grade tiap role otomatis' },
      { href: '/app/team-collabs', en: 'Team Collabs', id: 'Team Collabs', descEn: 'Teams building R&D together', descId: 'Tim yang bangun R&D bareng' },
    ],
  },
  {
    eyebrowEn: 'Work', eyebrowId: 'Kerja',
    items: [
      { href: '/app/jobs', en: 'Jobs', id: 'Lowongan', descEn: 'Full-time & freelance roles', descId: 'Peran full-time & freelance' },
      { href: '/app/projects', en: 'Projects', id: 'Proyek', descEn: 'Client projects open for bids', descId: 'Proyek klien yang dibuka' },
    ],
  },
  {
    eyebrowEn: 'Showcase', eyebrowId: 'Etalase',
    items: [
      { href: '/app/spotlight', en: 'Spotlight', id: 'Spotlight', descEn: 'Products and services members are shipping', descId: 'Produk dan jasa yang dirilis member' },
    ],
  },
];

const ecosystemColumns: MenuColumn[] = [
  {
    eyebrowEn: 'Talent', eyebrowId: 'Talent',
    items: [
      { href: '/app/talents', en: 'Talent', id: 'Talent', descEn: 'Book IT practitioners 1-on-1', descId: 'Booking praktisi IT 1-on-1' },
      { href: '/app/courses', en: 'Courses', id: 'Kursus', descEn: 'Courses by practitioners', descId: 'Kursus dari para praktisi' },
    ],
  },
  {
    eyebrowEn: 'Business', eyebrowId: 'Bisnis',
    items: [
      { href: '/app/agency', en: 'Agency', id: 'Agency', descEn: 'Approved agencies and their catalogues', descId: 'Agency terverifikasi & katalognya' },
      { href: '/app/services', en: 'Services', id: 'Layanan', descEn: 'Professional IT services', descId: 'Layanan IT profesional' },
    ],
  },
  {
    eyebrowEn: 'Community', eyebrowId: 'Komunitas',
    items: [
      { href: '/app/discussions', en: 'Discussions', id: 'Diskusi', descEn: 'Ask, answer, argue well', descId: 'Tanya, jawab, berdebat sehat' },
      { href: '/app/directory', en: 'Members', id: 'Member', descEn: 'Who is on the platform', descId: 'Siapa saja yang ada di sini' },
      { href: '/app/builds', en: 'Builds', id: 'Builds', descEn: 'What members are building now', descId: 'Yang lagi dibangun member' },
      { href: '/app/events', en: 'Events', id: 'Event', descEn: 'Meetups & hackathons', descId: 'Meetup & hackathon' },
      { href: '/about', en: 'About', id: 'Tentang', descEn: 'Why MasmasIT exists, and who started it', descId: 'Kenapa MasmasIT ada, dan siapa yang memulai' },
    ],
  },
];

export function Navbar() {
  const [open, setOpen] = useState(false);
  /* One dropdown at a time; the id is the trigger that owns the open panel. */
  const [menu, setMenu] = useState<'product' | 'ecosystem' | null>(null);
  const navRef = useRef<HTMLDivElement>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const { user, profile, roles, signOut } = useAuth();

  const isAdmin = roles.includes('super_admin') || roles.includes('regional_admin');
  const isCompany = roles.includes('company');
  const { lang, toggleLang, t } = useLang();
  const router = useRouter();

  const displayName = profile?.full_name || user?.email?.split('@')[0] || '';
  const initial = (profile?.full_name || user?.email || '?').charAt(0).toUpperCase();

  const handleSignOut = async () => {
    setOpen(false);
    await signOut();
    router.push('/');
    router.refresh();
  };
  const pathname = usePathname();

  // Transparent while resting at the very top, solid white once scrolled.
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [pathname]);

  useEffect(() => {
    setMenu(null);
  }, [pathname]);

  useEffect(() => {
    if (!menu) return;
    const onOutside = (e: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(e.target as Node)) setMenu(null);
    };
    const onEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenu(null);
    };
    document.addEventListener('mousedown', onOutside);
    document.addEventListener('keydown', onEscape);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      document.removeEventListener('keydown', onEscape);
    };
  }, [menu]);

  // Mouse users open the menu by hovering, so their click on the trigger
  // must not toggle it straight back closed. Touch and keyboard still toggle.
  const lastPointer = useRef<string>('');
  const openMenu = (id: 'product' | 'ecosystem') => (e: React.PointerEvent) => {
    if (e.pointerType !== 'mouse') return;
    if (closeTimer.current) clearTimeout(closeTimer.current);
    setMenu(id);
  };
  const scheduleCloseMenu = (e: React.PointerEvent) => {
    if (e.pointerType !== 'mouse') return;
    if (closeTimer.current) clearTimeout(closeTimer.current);
    closeTimer.current = setTimeout(() => setMenu(null), 150);
  };
  const onTriggerClick = (id: 'product' | 'ecosystem') => (e: React.MouseEvent) => {
    const viaMouse = e.detail > 0 && lastPointer.current === 'mouse';
    setMenu((v) => (viaMouse ? id : v === id ? null : id));
  };

  /* Mobile drawer: the same structure, flattened into one scrollable list. */
  const mobileGroups = [...productColumns, ...ecosystemColumns].map((c) => ({
    titleEn: c.eyebrowEn, titleId: c.eyebrowId, items: c.items,
  }));

  const triggerClass = (active: boolean) =>
    cn(
      'rounded-md px-3.5 py-2 text-base font-medium transition-all hover:bg-muted/50 hover:text-foreground',
      active ? 'bg-muted/60 text-foreground' : 'text-foreground/70'
    );

  const linkClass = (active: boolean) =>
    cn(
      'relative rounded-md px-3.5 py-2 text-base font-medium transition-all hover:bg-muted/50 hover:text-foreground',
      active ? 'text-foreground' : 'text-foreground/70'
    );

  const panelItem = (item: MenuItem) => (
    <Link
      key={item.href}
      href={item.href}
      className="group -mx-2 block rounded-md p-2 transition-colors hover:bg-muted/50"
    >
      <span>
        <span className="block text-base font-medium text-foreground">{t(item.en, item.id)}</span>
        <span className="block text-xs text-muted-foreground">{t(item.descEn, item.descId)}</span>
      </span>
    </Link>
  );

  // Only the homepage has a dark hero for the bar to float over transparently
  // — every other page's content starts right below it with no backdrop to
  // blend into, so the bar must stay solid there from scroll position zero,
  // or page content scrolling up underneath a transparent bar looks like it
  // collides with the nav links.
  const isHome = pathname === '/';
  const transparent = isHome && !scrolled && !menu && !open;
  const overDarkHero = transparent;

  return (
    <header
      className={cn(
        'fixed inset-x-0 top-0 z-50 w-full border-b text-foreground transition-[background-color,border-color,color] duration-300',
        transparent ? 'border-transparent bg-transparent' : 'border-border bg-white',
        overDarkHero && 'dark'
      )}
    >
      <div className="mx-auto max-w-7xl">
        {/* Three tracks, not justify-between: the wordmark and the action
            cluster are never the same width, so space-between leaves the nav
            sitting off to one side. Equal flex-1 basis-0 rails on both ends
            put the nav on the true centre line of the bar instead. */}
        <div className="flex h-16 items-center gap-4 px-4 sm:px-6 lg:px-8">
          {/* Logomark + wordmark: Plus Jakarta Sans ExtraBold, tightly tracked.
              This is also the only route home — there is no "Home" nav item.
              The mark is h-5, not h-6: its ink fills the full frame while the
              wordmark only fills its cap height, so matching the two boxes
              made the mark read a head taller than the type next to it. */}
          <div className="flex flex-1 basis-0 justify-start">
            <Link href="/" aria-label="MasmasIT home" className="flex shrink-0 items-center gap-2">
              <img
                src={(overDarkHero ? mmitLogoWhite : mmitLogo).src}
                alt=""
                aria-hidden
                className="h-5 w-auto shrink-0"
              />
              <span className="font-brand text-[22px] font-extrabold leading-none tracking-[-0.035em]">
                MasmasIT
              </span>
            </Link>
          </div>

          <nav ref={navRef} className="hidden items-center gap-0.5 lg:flex">
            <div className="relative" onPointerEnter={openMenu('product')} onPointerLeave={scheduleCloseMenu}>
              <button
                type="button"
                onPointerDown={(e) => { lastPointer.current = e.pointerType; }}
                onClick={onTriggerClick('product')}
                aria-expanded={menu === 'product'}
                className={triggerClass(menu === 'product')}
              >
                <StableLabel en="Product" id="Product" />
              </button>

              {menu === 'product' && (
                <div className="absolute left-1/2 top-full z-50 mt-2 w-[min(640px,calc(100vw-3rem))] -translate-x-1/2 animate-fade-up rounded-xl border border-border bg-white p-6 shadow-xl">
                  <div className="grid grid-cols-3 gap-6">
                    {productColumns.map((col) => (
                      <div key={col.eyebrowEn}>
                        <p className="eyebrow text-muted-foreground">
                          {t(col.eyebrowEn, col.eyebrowId)}
                        </p>
                        <div className="mt-3 flex flex-col gap-1">{col.items.map(panelItem)}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="relative" onPointerEnter={openMenu('ecosystem')} onPointerLeave={scheduleCloseMenu}>
              <button
                type="button"
                onPointerDown={(e) => { lastPointer.current = e.pointerType; }}
                onClick={onTriggerClick('ecosystem')}
                aria-expanded={menu === 'ecosystem'}
                className={triggerClass(menu === 'ecosystem')}
              >
                <StableLabel en="Ecosystem" id="Ekosistem" />
              </button>

              {menu === 'ecosystem' && (
                <div className="absolute left-1/2 top-full z-50 mt-2 w-[min(640px,calc(100vw-3rem))] -translate-x-1/2 animate-fade-up rounded-xl border border-border bg-white p-6 shadow-xl">
                  <div className="grid grid-cols-3 gap-6">
                    {ecosystemColumns.map((col, i) => (
                      <div
                        key={col.eyebrowEn}
                        /* Community is the ecosystem's own third, not a
                           regular category of listings — a rule sets it apart. */
                        className={i === ecosystemColumns.length - 1 ? 'border-l border-border pl-6' : ''}
                      >
                        <p className="eyebrow text-muted-foreground">
                          {t(col.eyebrowEn, col.eyebrowId)}
                        </p>
                        <div className="mt-3 flex flex-col gap-1">{col.items.map(panelItem)}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <Link href="/app/discover" className={linkClass(pathname === '/app/discover')}>
              <StableLabel en="Discover" id="Discover" />
              {pathname === '/app/discover' && (
                <span className="absolute -bottom-px left-3.5 right-3.5 h-0.5 rounded-full bg-foreground" />
              )}
            </Link>

            <Link href="/contact" className={linkClass(pathname === '/contact')}>
              <StableLabel en="Contact Us" id="Hubungi Kami" />
              {pathname === '/contact' && (
                <span className="absolute -bottom-px left-3.5 right-3.5 h-0.5 rounded-full bg-foreground" />
              )}
            </Link>
          </nav>

          <div className="hidden flex-1 basis-0 items-center justify-end gap-1.5 lg:flex">
            {/* Search is a signed-in tool: a logged-out visitor can only see
                public marketing pages, so a search box on the landing page
                promises results the RLS policies will never return. */}
            {user && <GlobalSearch />}
            {user && (
              <Link
                href="/app/pesan"
                aria-label={t('Messages', 'Pesan')}
                className="relative flex h-10 w-10 items-center justify-center rounded-md text-foreground/70 transition-colors hover:bg-muted hover:text-foreground"
              >
                <MessageCircle className="h-5 w-5" />
                <MessagesUnreadBadge className="absolute right-1 top-1" />
              </Link>
            )}
            {user && <NotificationBell />}
            <button
              onClick={toggleLang}
              className="rounded-md px-2.5 py-2 text-xs font-semibold"
              aria-label={t('Switch to Bahasa Indonesia', 'Ganti ke English')}
            >
              <span className={lang === 'en' ? 'text-foreground' : 'text-muted-foreground'}>EN</span>
              <span className="text-muted-foreground/60"> / </span>
              <span className={lang === 'id' ? 'text-foreground' : 'text-muted-foreground'}>ID</span>
            </button>
            {user ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button className="flex items-center gap-2 rounded-full border border-border/50 py-1 pl-1 pr-3 text-base font-medium transition-colors hover:bg-muted">
                    <Avatar className="h-7 w-7">
                      {profile?.avatar_url && <AvatarImage src={profile.avatar_url} alt={displayName} />}
                      <AvatarFallback className="bg-primary/15 text-xs text-primary">{initial}</AvatarFallback>
                    </Avatar>
                    <span className="max-w-[120px] truncate">{displayName}</span>
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <DropdownMenuLabel className="flex flex-col">
                    <span className="truncate">{displayName}</span>
                    <span className="truncate text-xs font-normal text-muted-foreground">{user.email}</span>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem asChild>
                    <Link href="/app/dashboard">{t('Home', 'Beranda')}</Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link href="/app/settings">{t('Settings', 'Pengaturan')}</Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link href="/app/profile">{t('Profile', 'Profil')}</Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link href="/app/activity">{t('My Activity', 'Aktivitas Saya')}</Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link href="/app/pesan">{t('Messages', 'Pesan')}</Link>
                  </DropdownMenuItem>
                  {isCompany && (
                    <DropdownMenuItem asChild>
                      <Link href="/app/jobs/applicants">{t('Job Applicants', 'Pelamar Lowongan')}</Link>
                    </DropdownMenuItem>
                  )}
                  {isAdmin && (
                    <>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem asChild>
                        <Link href="/app/admin">{t('Admin Panel', 'Panel Admin')}</Link>
                      </DropdownMenuItem>
                    </>
                  )}
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={handleSignOut} className="text-destructive focus:text-destructive">
                    {t('Sign out', 'Keluar')}
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <>
                <Link href="/login">
                  <Button variant="ghost" size="sm" className="h-10 px-3.5 text-base font-medium hover:bg-muted/50">
                    <StableLabel en="Sign in" id="Masuk" />
                  </Button>
                </Link>
                {/* Nearly every path through the site ends at a login wall, so
                    this is the primary route, not a secondary CTA: solid fill,
                    heavier type, never an outline. */}
                <Link href="/register">
                  <Button size="sm" className="h-10 rounded-full px-5 text-base font-semibold shadow-sm">
                    <StableLabel en="Get Started" id="Daftar" />
                  </Button>
                </Link>
              </>
            )}
          </div>

          <button
            className="ml-auto rounded-md p-2 lg:hidden"
            onClick={() => setOpen(!open)}
            aria-expanded={open}
            aria-label={open ? t('Close menu', 'Tutup menu') : t('Open menu', 'Buka menu')}
          >
            {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>

        {open && (
          <div className="max-h-[calc(100vh-4rem)] overflow-y-auto border-t border-border bg-white lg:hidden animate-fade-up">
            <nav className="flex flex-col gap-0.5 px-4 py-4">
              {mobileGroups.map((group) => (
                <div key={group.titleEn} className="mt-3">
                  <p className="eyebrow px-3 text-muted-foreground">{t(group.titleEn, group.titleId)}</p>
                  <div className="mt-1 flex flex-col gap-0.5">
                    {group.items.map((item) => (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={() => setOpen(false)}
                        className={cn(
                          'rounded-md px-3 py-2.5 text-base font-medium transition-colors hover:bg-muted',
                          pathname === item.href ? 'bg-primary/5 text-primary' : 'text-muted-foreground'
                        )}
                      >
                        {t(item.en, item.id)}
                      </Link>
                    ))}
                  </div>
                </div>
              ))}

              <div className="mt-3 flex flex-col gap-0.5 border-t border-border/40 pt-3">
                <Link
                  href="/app/discover"
                  onClick={() => setOpen(false)}
                  className={cn(
                    'rounded-md px-3 py-2.5 text-base font-medium transition-colors hover:bg-muted',
                    pathname === '/app/discover' ? 'bg-primary/5 text-primary' : 'text-foreground'
                  )}
                >
                  {t('Discover', 'Discover')}
                </Link>
                <Link
                  href="/contact"
                  onClick={() => setOpen(false)}
                  className={cn(
                    'rounded-md px-3 py-2.5 text-base font-medium transition-colors hover:bg-muted',
                    pathname === '/contact' ? 'bg-primary/5 text-primary' : 'text-foreground'
                  )}
                >
                  {t('Contact Us', 'Hubungi Kami')}
                </Link>
                {user && (
                  <Link
                    href="/app/pesan"
                    onClick={() => setOpen(false)}
                    className={cn(
                      'flex items-center justify-between rounded-md px-3 py-2.5 text-base font-medium transition-colors hover:bg-muted',
                      pathname === '/app/pesan' ? 'bg-primary/5 text-primary' : 'text-muted-foreground'
                    )}
                  >
                    {t('Messages', 'Pesan')}
                    <MessagesUnreadBadge />
                  </Link>
                )}
                {user && (
                  <Link
                    href="/app/profile"
                    onClick={() => setOpen(false)}
                    className={cn(
                      'rounded-md px-3 py-2.5 text-base font-medium transition-colors hover:bg-muted',
                      pathname === '/app/profile' ? 'bg-primary/5 text-primary' : 'text-muted-foreground'
                    )}
                  >
                    {t('Profile', 'Profil')}
                  </Link>
                )}
                {user && isCompany && (
                  <Link
                    href="/app/jobs/applicants"
                    onClick={() => setOpen(false)}
                    className={cn(
                      'rounded-md px-3 py-2.5 text-base font-medium transition-colors hover:bg-muted',
                      pathname === '/app/jobs/applicants' ? 'bg-primary/5 text-primary' : 'text-muted-foreground'
                    )}
                  >
                    {t('Job Applicants', 'Pelamar Lowongan')}
                  </Link>
                )}
              </div>

              {user && (
                <div className="mt-2 flex items-center gap-3 rounded-md border border-border/40 px-3 py-2">
                  <Avatar className="h-8 w-8">
                    {profile?.avatar_url && <AvatarImage src={profile.avatar_url} alt={displayName} />}
                    <AvatarFallback className="bg-primary/15 text-xs text-primary">{initial}</AvatarFallback>
                  </Avatar>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{displayName}</p>
                    <p className="truncate text-xs text-muted-foreground">{user.email}</p>
                  </div>
                  <Button variant="ghost" size="sm" onClick={handleSignOut} className="text-destructive">
                    {t('Sign out', 'Keluar')}
                  </Button>
                </div>
              )}
              {/* Two rows, not one — Search/EN-ID/Sign in/Get Started never
                  fit on one line at phone width without wrapping mid-word. */}
              <div className="mt-3 flex items-center justify-between gap-2 border-t border-border/40 pt-3">
                <div className="flex min-w-0 items-center gap-1">
                  {user && <GlobalSearch />}
                  {user && <NotificationBell />}
                </div>
                <button
                  onClick={toggleLang}
                  className="shrink-0 rounded-md px-2.5 py-2 text-xs font-semibold"
                  aria-label={t('Switch to Bahasa Indonesia', 'Ganti ke English')}
                >
                  <span className={lang === 'en' ? 'text-foreground' : 'text-muted-foreground'}>EN</span>
                  <span className="text-muted-foreground/60"> / </span>
                  <span className={lang === 'id' ? 'text-foreground' : 'text-muted-foreground'}>ID</span>
                </button>
              </div>
              <div className="mt-2 flex items-center gap-2">
                {user ? (
                  <Link href="/app/dashboard" onClick={() => setOpen(false)} className="flex-1">
                    <Button size="sm" className="w-full">
                      {t('Dashboard', 'Dashboard')}
                    </Button>
                  </Link>
                ) : (
                  <>
                    <Link href="/login" onClick={() => setOpen(false)} className="flex-1">
                      <Button variant="ghost" size="sm" className="h-10 w-full text-base font-medium hover:bg-transparent">{t('Sign in', 'Masuk')}</Button>
                    </Link>
                    <Link href="/register" onClick={() => setOpen(false)} className="flex-1">
                      <Button size="sm" className="h-10 w-full rounded-full text-base font-semibold shadow-sm">{t('Get Started', 'Daftar')}</Button>
                    </Link>
                  </>
                )}
              </div>
            </nav>
          </div>
        )}
      </div>
    </header>
  );
}
