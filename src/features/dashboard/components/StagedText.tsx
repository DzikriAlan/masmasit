'use client';

import { useLayoutEffect, useRef, useState } from 'react';

import { useLang } from '@/components/language-provider';
import { LinkifiedText } from '@/shared/lib/linkify';

/** A short post fits in this many lines and gets no button at all. */
export const FIRST_LINES = 3;
/** Every "read more" opens this many more lines. */
export const STEP_LINES = 10;

/**
 * Post text with "read more" in steps and "see less" back to the start.
 * Short text shows no button and does nothing when clicked.
 */
export function StagedText({ text }: Readonly<{ text: string }>) {
  const { t } = useLang();
  const ref = useRef<HTMLParagraphElement>(null);
  const [stage, setStage] = useState(0);
  const [overflows, setOverflows] = useState(false);
  const lines = FIRST_LINES + stage * STEP_LINES;
  const body = text.replace(/\r\n?/g, '\n').trim();

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => setOverflows(el.scrollHeight > el.clientHeight + 1);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [body, lines]);

  return (
    <div>
      <p
        ref={ref}
        className="whitespace-pre-wrap break-words text-sm leading-relaxed text-muted-foreground"
        style={{ display: '-webkit-box', WebkitBoxOrient: 'vertical', WebkitLineClamp: lines, overflow: 'hidden' }}
      >
        <LinkifiedText text={body} />
      </p>
      {(overflows || stage > 0) && (
        <div className="mt-1 flex gap-4 text-sm font-medium">
          {overflows && (
            <button type="button" onClick={() => setStage((s) => s + 1)} className="text-muted-foreground hover:text-primary hover:underline">
              {t('…read more', '…selengkapnya')}
            </button>
          )}
          {stage > 0 && (
            <button type="button" onClick={() => setStage(0)} className="text-muted-foreground hover:text-primary hover:underline">
              {t('see less', 'lebih sedikit')}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
