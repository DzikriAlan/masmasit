'use client';

import { useLayoutEffect, useRef, useState } from 'react';

import { useLang } from '@/components/language-provider';
import { LinkifiedText } from '@/shared/lib/linkify';

/**
 * Free text written or pasted by a member (build and spotlight descriptions),
 * shown exactly as they arranged it: line breaks, blank lines and spacing are
 * kept, links are clickable, and long text folds behind "Show more".
 */
export function ExpandableText({
  text,
  lines = 6,
  className,
}: Readonly<{ text: string; lines?: number; className?: string }>) {
  const { t } = useLang();
  const ref = useRef<HTMLParagraphElement>(null);
  const [expanded, setExpanded] = useState(false);
  const [overflows, setOverflows] = useState(false);

  // Leading/trailing blank lines are noise; everything in between stays as typed.
  const body = text.replace(/\r\n?/g, '\n').replace(/^\s*\n/, '').trimEnd();

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || expanded) return;
    const measure = () => setOverflows(el.scrollHeight > el.clientHeight + 1);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [body, lines, expanded]);

  return (
    <div className={className}>
      <p
        ref={ref}
        className="whitespace-pre-wrap break-words text-sm leading-relaxed text-muted-foreground"
        style={expanded ? undefined : { display: '-webkit-box', WebkitBoxOrient: 'vertical', WebkitLineClamp: lines, overflow: 'hidden' }}
      >
        <LinkifiedText text={body} />
      </p>
      {(overflows || expanded) && (
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          aria-expanded={expanded}
          className="mt-1 text-sm font-medium text-foreground hover:underline"
        >
          {expanded ? t('Show less', 'Tampilkan lebih sedikit') : t('Show more', 'Tampilkan lebih banyak')}
        </button>
      )}
    </div>
  );
}
