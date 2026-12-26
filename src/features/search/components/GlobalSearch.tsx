'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { Search } from 'lucide-react';
import { useAuth } from '@/components/auth-provider';
import { useLang } from '@/components/language-provider';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';

import type { DataSearch } from '@/features/search/types/searchTypes';
import { useSearchControllers } from '@/features/search/controllers/searchControllers';
import { SearchTypeBadge } from '@/features/search/components/SearchTypeBadge';

type SearchResult = DataSearch;

export function GlobalSearch({ bar = false }: { bar?: boolean } = {}) {
  const { user } = useAuth();
  const { t } = useLang();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  const { fetchSearch, setGetSearch } = useSearchControllers();

  const results: SearchResult[] = query.length < 2 ? [] : fetchSearch.data ?? [];
  const loading = query.length >= 2 && fetchSearch.isFetching;

  useEffect(() => {
    const handler = setTimeout(() => setGetSearch({ query }), 250);
    return () => clearTimeout(handler);
  }, [query, setGetSearch]);

  useEffect(() => {
    if (open) setTimeout(() => inputRef.current?.focus(), 50);
    else setQuery('');
  }, [open]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') { e.preventDefault(); setOpen(true); }
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const modifySelect = (href: string) => {
    router.push(href);
    setOpen(false);
  };

  return (
    <>
      {bar ? (
        <button
          onClick={() => setOpen(true)}
          aria-label={t('Search', 'Cari')}
          className="flex h-9 w-full items-center gap-2 rounded-md border border-border bg-muted/50 px-3 text-sm text-muted-foreground transition-colors hover:bg-muted"
        >
          <Search className="h-4 w-4" />
          <span className="flex-1 truncate text-left">{t('Search', 'Cari')}</span>
          <kbd className="hidden rounded border border-border px-1.5 text-[10px] lg:block">Ctrl K</kbd>
        </button>
      ) : (
        <button
          onClick={() => setOpen(true)}
          aria-label={t('Search', 'Cari')}
          className="flex h-10 w-10 items-center justify-center rounded-md text-foreground/70 transition-colors hover:bg-muted hover:text-foreground"
        >
          <Search className="h-5 w-5" />
        </button>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-xl p-0 gap-0 overflow-hidden">
          <div className="flex items-center gap-3 border-b border-border/40 p-4">
            <input
              ref={inputRef}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t('Search members, jobs, events, discussions...', 'Cari member, lowongan, event, diskusi...')}
              className="flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
            />
            {loading && <span className="shrink-0 text-xs text-muted-foreground">{t('Searching…', 'Mencari…')}</span>}
          </div>
          <div className="max-h-80 overflow-y-auto p-2">
            {query.length < 2 ? (
              <p className="py-8 text-center text-sm text-muted-foreground">{t('Start typing to search...', 'Mulai mengetik untuk mencari...')}</p>
            ) : results.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted-foreground">{t('No results found', 'Tidak ada hasil')}</p>
            ) : (
              results.map((r) => {
                return (
                  <button
                    key={`${r.type}-${r.id}`}
                    onClick={() => modifySelect(r.href)}
                    className="flex w-full items-center gap-3 rounded-lg p-3 text-left transition-colors hover:bg-muted/50"
                  >
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{r.title}</p>
                      <p className="text-xs text-muted-foreground truncate">{r.subtitle}</p>
                    </div>
                    <SearchTypeBadge type={r.type} />
                  </button>
                );
              })
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
