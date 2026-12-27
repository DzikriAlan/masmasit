'use client';

import { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

import { useLang } from '@/components/language-provider';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';

const MAX_SHOWN = 4;

/**
 * Pictures of a post, laid out the way LinkedIn does it: one picture at its own
 * ratio, two side by side, three as one big and two small, four or more as a grid
 * with "+N" on the last tile. A tap opens the picture full size.
 */
export function PostImages({ images }: Readonly<{ images: string[] }>) {
  const { t } = useLang();
  const [open, setOpen] = useState<number | null>(null);
  if (images.length === 0) return null;

  const shown = images.slice(0, MAX_SHOWN);
  const extra = images.length - MAX_SHOWN;
  const tile = (src: string, i: number, className = '') => (
    <button key={src} type="button" onClick={() => setOpen(i)} className={`relative block overflow-hidden bg-muted ${className}`} aria-label={t('Open picture', 'Buka gambar')}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt="" loading="lazy" className="h-full w-full object-cover" />
      {extra > 0 && i === MAX_SHOWN - 1 && (
        <span className="absolute inset-0 flex items-center justify-center bg-black/55 text-2xl font-semibold text-white">+{extra}</span>
      )}
    </button>
  );

  let layout: React.ReactNode;
  if (shown.length === 1) {
    layout = (
      <button type="button" onClick={() => setOpen(0)} className="block w-full bg-muted" aria-label={t('Open picture', 'Buka gambar')}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={shown[0]} alt="" loading="lazy" className="mx-auto max-h-[32rem] w-full object-contain" />
      </button>
    );
  } else if (shown.length === 2) {
    layout = <div className="grid grid-cols-2 gap-0.5">{shown.map((s, i) => tile(s, i, 'aspect-[4/5]'))}</div>;
  } else if (shown.length === 3) {
    layout = (
      <div className="grid h-72 grid-cols-2 grid-rows-2 gap-0.5 sm:h-96">
        {tile(shown[0], 0, 'row-span-2')}
        {tile(shown[1], 1)}
        {tile(shown[2], 2)}
      </div>
    );
  } else {
    layout = <div className="grid h-72 grid-cols-2 grid-rows-2 gap-0.5 sm:h-96">{shown.map((s, i) => tile(s, i))}</div>;
  }

  const go = (d: number) => setOpen((v) => (v === null ? v : (v + d + images.length) % images.length));
  return (
    <>
      <div className="mt-2 overflow-hidden">{layout}</div>
      <Dialog open={open !== null} onOpenChange={(o) => !o && setOpen(null)}>
        <DialogContent className="max-w-4xl border-0 bg-black/95 p-2 sm:p-4">
          <DialogTitle className="sr-only">{t('Picture', 'Gambar')}</DialogTitle>
          {open !== null && (
            <div className="relative flex items-center justify-center">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={images[open]} alt="" className="max-h-[80vh] w-auto max-w-full object-contain" />
              {images.length > 1 && (
                <>
                  <button type="button" onClick={() => go(-1)} aria-label={t('Previous', 'Sebelumnya')} className="absolute left-1 top-1/2 -translate-y-1/2 rounded-md bg-black/60 p-2 text-white"><ChevronLeft className="h-5 w-5" /></button>
                  <button type="button" onClick={() => go(1)} aria-label={t('Next', 'Berikutnya')} className="absolute right-1 top-1/2 -translate-y-1/2 rounded-md bg-black/60 p-2 text-white"><ChevronRight className="h-5 w-5" /></button>
                </>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
