'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { X } from 'lucide-react';

import { useAuth } from '@/components/auth-provider';
import { useLang } from '@/components/language-provider';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';

/* Short guide to the three features members most often miss. Kept to three
   steps and one action each ("coba satu fitur"). */
const STEPS = [
  {
    href: '/app/spotlight',
    en: 'Spotlight',
    id: 'Spotlight',
    bodyEn: 'Show what you built and see what other members shipped. The most liked builds rank first.',
    bodyId: 'Tampilkan karyamu dan lihat apa yang dirilis member lain. Karya dengan like terbanyak ada di atas.',
    ctaEn: 'Open Spotlight',
    ctaId: 'Buka Spotlight',
  },
  {
    href: '/app/projects',
    en: 'Projects',
    id: 'Proyek',
    bodyEn: 'Find real projects from companies, or post one and receive bids.',
    bodyId: 'Temukan proyek nyata dari perusahaan, atau pasang proyek dan terima penawaran.',
    ctaEn: 'Browse projects',
    ctaId: 'Lihat proyek',
  },
  {
    href: '/app/team-builder',
    en: 'Team Builder',
    id: 'Team Builder',
    bodyEn: 'Put a team together for an idea, or join one that needs your skills.',
    bodyId: 'Bentuk tim untuk sebuah ide, atau gabung tim yang butuh keahlianmu.',
    ctaEn: 'Open Team Builder',
    ctaId: 'Buka Team Builder',
  },
] as const;

const doneKey = (uid: string) => `mm:guide-done:${uid}`;

const readDone = (uid: string) => {
  try {
    return window.localStorage.getItem(doneKey(uid)) === '1';
  } catch {
    return false;
  }
};

/** Dashboard card for new members. Closing it is remembered on this device; it never blocks the page. */
export default function FeatureGuideCard() {
  const { user } = useAuth();
  const { t } = useLang();
  // Hidden until we know this device has not dismissed it, so it never flashes.
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    setVisible(!!user && !readDone(user.id));
  }, [user]);

  if (!visible || !user) return null;

  const close = () => {
    try {
      window.localStorage.setItem(doneKey(user.id), '1');
    } catch {
      // Storage blocked: the card simply returns next visit.
    }
    setVisible(false);
  };

  return (
    <Card className="mb-8 border-primary/20">
      <CardContent className="p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-semibold">{t('Start here: three things to try', 'Mulai dari sini: tiga hal untuk dicoba')}</h2>
            <p className="mt-1 text-sm text-muted-foreground">{t('Pick one. It takes a minute.', 'Pilih satu. Cuma butuh semenit.')}</p>
          </div>
          <Button variant="ghost" size="icon" onClick={close} aria-label={t('Close guide', 'Tutup panduan')}>
            <X className="h-4 w-4" />
          </Button>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          {STEPS.map((s) => (
            <div key={s.href} className="flex flex-col rounded-lg border border-border/60 p-4">
              <h3 className="text-sm font-semibold">{t(s.en, s.id)}</h3>
              <p className="mt-1 flex-1 text-sm text-muted-foreground">{t(s.bodyEn, s.bodyId)}</p>
              <Button asChild size="sm" variant="outline" className="mt-3 w-fit">
                <Link href={s.href}>{t(s.ctaEn, s.ctaId)}</Link>
              </Button>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
