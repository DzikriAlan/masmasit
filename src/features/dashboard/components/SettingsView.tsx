'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { ArrowLeft, Bell, ChevronRight, Globe, KeyRound, LayoutGrid, LogOut, UserRound, BarChart3, type LucideIcon } from 'lucide-react';

import { useAuth } from '@/components/auth-provider';
import { useLang } from '@/components/language-provider';
import { Button } from '@/components/ui/button';
import { useNotificationsControllers } from '@/features/notifications/controllers/notificationsControllers';
import { DevicePush } from '@/features/push/components/DevicePush';
import ChangePasswordCard from '@/features/profile/components/ChangePasswordCard';

/* Settings, laid out like Instagram's: on desktop a left panel that scrolls on its own
   (title, then the grouped menu) and the chosen item on the right, in a narrow column
   of cards; it opens on the first item. On a phone the list is the page and an item
   opens with a back button. Only existing settings are here. */

type Key = 'profile' | 'notifications' | 'account' | 'language' | 'roles' | 'summary';
export type RoleLink = { href: string; icon: LucideIcon; label: string };

export function SettingsView({ roleLinks, summary }: { roleLinks: RoleLink[]; summary: React.ReactNode }) {
  const { t, lang, toggleLang } = useLang();
  const { user, isEmailVerified, resendVerification, signOut } = useAuth();
  const router = useRouter();
  const params = useSearchParams();
  const { fetchNotifications, changeNotificationsAllRead } = useNotificationsControllers(user?.id);
  const raw = params.get('s');

  const groups: { title: string; items: { key: Key; icon: LucideIcon; label: string }[] }[] = [
    { title: t('Your account', 'Akunmu'), items: [
      { key: 'profile', icon: UserRound, label: t('Edit profile', 'Ubah profil') },
      { key: 'account', icon: KeyRound, label: t('Account and security', 'Akun dan keamanan') },
    ] },
    { title: t('Preferences', 'Preferensi'), items: [
      { key: 'notifications', icon: Bell, label: t('Notifications', 'Notifikasi') },
      { key: 'language', icon: Globe, label: t('Language', 'Bahasa') },
    ] },
    { title: t('Work', 'Pekerjaan'), items: [
      { key: 'roles', icon: LayoutGrid, label: t('Role panels', 'Panel peran') },
      { key: 'summary', icon: BarChart3, label: t('Activity summary', 'Ringkasan aktivitas') },
    ] },
  ];
  const all = groups.flatMap((g) => g.items);
  const active = all.find((i) => i.key === raw) ?? null;
  const shown = active ?? all[0]; // desktop always shows an item; a phone shows the list
  const go = (k: Key | null) => router.replace(k ? `/app/settings?s=${k}` : '/app/settings', { scroll: false });

  const row = 'flex w-full items-center gap-3 rounded-md px-3 py-3 text-left text-sm transition-colors';
  const list = (
    <nav aria-label={t('Settings', 'Pengaturan')} className="space-y-5">
      {groups.map((g) => (
        <div key={g.title}>
          <p className="px-3 pb-1 text-xs font-semibold text-muted-foreground">{g.title}</p>
          {g.items.map((i) => (
            <button
              key={i.key}
              type="button"
              onClick={() => go(i.key)}
              aria-current={shown.key === i.key ? 'page' : undefined}
              className={`${row} ${active?.key === i.key ? 'bg-muted font-medium' : shown.key === i.key ? 'hover:bg-muted lg:bg-muted lg:font-medium' : 'hover:bg-muted'}`}
            >
              <i.icon className="h-6 w-6 shrink-0" aria-hidden /> <span className="flex-1">{i.label}</span>
              <ChevronRight className="h-4 w-4 text-muted-foreground lg:hidden" aria-hidden />
            </button>
          ))}
        </div>
      ))}
      <button
        type="button"
        onClick={async () => { await signOut(); router.push('/'); router.refresh(); }}
        className={`${row} text-destructive hover:bg-destructive/10`}
      >
        <LogOut className="h-6 w-6 shrink-0" aria-hidden /> {t('Sign out', 'Keluar')}
      </button>
    </nav>
  );

  const unread = (fetchNotifications.data ?? []).filter((n) => !n.is_read).length;
  const body: Record<Key, React.ReactNode> = {
    profile: (
      <div className="space-y-3"><p className="text-sm text-muted-foreground">{t('Name, photo, headline, experience and skills.', 'Nama, foto, headline, pengalaman, dan skill.')}</p>
        <Link href="/app/profile"><Button size="sm">{t('Open profile editor', 'Buka editor profil')}</Button></Link></div>
    ),
    account: (
      <div className="space-y-4">
        <div className="rounded-lg border border-border p-4">
          <p className="text-sm font-medium">{t('Email', 'Email')}</p>
          <p className="break-all text-sm text-muted-foreground">{user?.email}</p>
          <p className={`mt-1 text-xs ${isEmailVerified ? 'text-emerald-600' : 'text-warning'}`}>{isEmailVerified ? t('Verified', 'Terverifikasi') : t('Not verified yet', 'Belum terverifikasi')}</p>
          {!isEmailVerified && <Button size="sm" variant="outline" className="mt-3" onClick={() => resendVerification()}>{t('Send verification email', 'Kirim email verifikasi')}</Button>}
        </div>
        <ChangePasswordCard />
      </div>
    ),
    notifications: (
      <div className="space-y-3">
        <p className="text-sm text-muted-foreground">{unread > 0 ? t(`${unread} unread notifications.`, `${unread} notifikasi belum dibaca.`) : t('You are all caught up.', 'Semua sudah dibaca.')}</p>
        {unread > 0 && <Button size="sm" variant="outline" onClick={() => changeNotificationsAllRead.mutate()}>{t('Mark all as read', 'Tandai semua dibaca')}</Button>}
        <DevicePush />
        <p className="text-xs text-muted-foreground">{t('Open the bell on the home page to read them.', 'Buka ikon lonceng di beranda untuk membacanya.')}</p>
      </div>
    ),
    language: (
      <div className="space-y-3"><p className="text-sm text-muted-foreground">{t('Current language:', 'Bahasa saat ini:')} <b>{lang === 'en' ? 'English' : 'Bahasa Indonesia'}</b></p>
        <Button size="sm" variant="outline" onClick={toggleLang}>{lang === 'en' ? 'Bahasa Indonesia' : 'English'}</Button></div>
    ),
    roles: (
      <div className="grid gap-2 sm:grid-cols-2">
        {roleLinks.map((l) => (
          <Link key={l.href} href={l.href} className="flex items-center gap-2.5 rounded-lg border border-border p-3 text-sm transition-colors hover:bg-muted">
            <l.icon className="h-4 w-4 text-primary" aria-hidden /> {l.label}
          </Link>
        ))}
      </div>
    ),
    summary: <div>{summary}</div>,
  };

  return (
    <div className="mx-auto max-w-5xl lg:grid lg:grid-cols-[300px_minmax(0,1fr)]">
      <div className={`${active ? 'hidden lg:block' : ''} lg:sticky lg:top-4 lg:max-h-[calc(100svh-2rem)] lg:self-start lg:overflow-y-auto lg:border-r lg:border-border lg:pr-4`}>
        <h1 className="mb-4 px-3 text-xl font-semibold">{t('Settings', 'Pengaturan')}</h1>
        {list}
      </div>
      <section className={`${active ? '' : 'hidden lg:block'} min-w-0 lg:px-8`}>
        <div className="mx-auto max-w-[600px]">
          <button type="button" onClick={() => go(null)} className="mb-3 flex items-center gap-1.5 text-sm text-muted-foreground lg:hidden"><ArrowLeft className="h-4 w-4" aria-hidden /> {t('Settings', 'Pengaturan')}</button>
          <h2 className="mb-4 text-xl font-semibold">{shown.label}</h2>
          {shown.key === 'account' ? body.account /* already cards */ : <div className="rounded-lg border border-border bg-card p-4">{body[shown.key]}</div>}
        </div>
      </section>
    </div>
  );
}
