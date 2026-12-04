'use client';

import { useState } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';

import { useLang } from '@/components/language-provider';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { FileUpload } from '@/features/uploads/components/FileUpload';
import { cn } from '@/shared/lib/utils';

export const BUILDS_MAX_IMAGES = 4;

interface PickerProps {
  images: string[];
  onEditImages: (images: string[]) => void;
}

/**
 * Up to four screenshots per build. Files go to the existing public
 * `portfolios` bucket under the uploader's own uid folder (migration 010),
 * so no new storage policy is needed.
 */
export function BuildsImagesPicker({ images, onEditImages }: PickerProps) {
  const { t } = useLang();
  const canAddMore = images.length < BUILDS_MAX_IMAGES;

  const submitImage = (url: string) => {
    if (!url || images.length >= BUILDS_MAX_IMAGES) return;
    onEditImages([...images, url]);
  };

  const clearImage = (index: number) => {
    onEditImages(images.filter((_, i) => i !== index));
  };

  return (
    <div className="space-y-2">
      <p className="text-sm font-medium">
        {t('Images (optional)', 'Gambar (opsional)')}{' '}
        <span className="font-normal text-muted-foreground">
          {images.length}/{BUILDS_MAX_IMAGES}
        </span>
      </p>
      <div className="flex flex-wrap gap-3">
        {images.map((url, index) => (
          <div key={url} className="group relative">
            <img src={url} alt="" className="h-32 w-32 rounded-lg border border-border/60 object-cover" />
            <button
              type="button"
              onClick={() => clearImage(index)}
              aria-label={t('Remove image', 'Hapus gambar')}
              className="absolute -right-2 -top-2 rounded-full bg-destructive p-1 text-destructive-foreground"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
        {/* Keyed by count so the uploader resets to an empty drop zone after
            every upload instead of holding on to the last preview. */}
        {canAddMore && (
          <FileUpload key={images.length} bucket="portfolios" onUpload={submitImage} existingUrl={null} />
        )}
      </div>
      {!canAddMore && (
        <p className="text-xs text-muted-foreground">
          {t('Maximum of 4 images reached.', 'Maksimal 4 gambar sudah tercapai.')}
        </p>
      )}
    </div>
  );
}

interface GalleryProps {
  images: string[];
  title: string;
}

/** Read-only gallery under a build post: a small collage; a tile opens the viewer. */
export function BuildsImagesGallery({ images, title }: GalleryProps) {
  const { t } = useLang();
  const [openAt, setOpenAt] = useState<number | null>(null);

  if (images.length === 0) return null;

  // LinkedIn-style collage in a small fixed frame: 1 image fills it, 2 sit side
  // by side, 3+ show one large tile and two small ones; the last small tile
  // carries "+N" when there are more pictures than tiles.
  const shown = images.slice(0, 3);
  const hidden = images.length - shown.length;
  const tile = (url: string, index: number, className?: string) => (
    <button
      key={url}
      type="button"
      onClick={() => setOpenAt(index)}
      aria-label={t(`Open image ${index + 1} of ${images.length}`, `Buka gambar ${index + 1} dari ${images.length}`)}
      className={cn('group relative overflow-hidden bg-muted focus:outline-none focus-visible:ring-2 focus-visible:ring-ring', className)}
    >
      <img
        src={url}
        alt={`${title} ${index + 1}`}
        loading="lazy"
        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
      />
      {index === shown.length - 1 && hidden > 0 && (
        <span className="absolute inset-0 flex items-center justify-center bg-black/55 text-2xl font-semibold text-white">
          +{hidden}
        </span>
      )}
    </button>
  );

  return (
    <>
      <div
        className={cn(
          'mt-3 grid aspect-[16/9] w-full max-w-lg gap-1 overflow-hidden rounded-lg border border-border/60',
          shown.length === 1 && 'grid-cols-1',
          shown.length === 2 && 'grid-cols-2',
          shown.length === 3 && 'grid-cols-[2fr_1fr] grid-rows-2'
        )}
      >
        {shown.map((url, index) => tile(url, index, shown.length === 3 && index === 0 ? 'row-span-2' : undefined))}
      </div>

      <BuildsImagesViewer images={images} title={title} index={openAt} onIndexChange={setOpenAt} />
    </>
  );
}

/** Full-size viewer in a modal, so pictures never open the storage URL in a new tab. */
function BuildsImagesViewer({
  images,
  title,
  index,
  onIndexChange,
}: Readonly<{ images: string[]; title: string; index: number | null; onIndexChange: (index: number | null) => void }>) {
  const { t } = useLang();
  const open = index !== null;
  const current = index ?? 0;
  const many = images.length > 1;
  const go = (step: number) => onIndexChange((current + step + images.length) % images.length);

  return (
    <Dialog open={open} onOpenChange={(value) => !value && onIndexChange(null)}>
      <DialogContent
        aria-describedby={undefined}
        className="max-w-4xl gap-3 border-none bg-zinc-950 p-3 text-white sm:p-4 [&>button]:text-white"
        onKeyDown={(event) => {
          if (!many) return;
          if (event.key === 'ArrowRight') go(1);
          if (event.key === 'ArrowLeft') go(-1);
        }}
      >
        <DialogTitle className="pr-8 text-sm font-medium text-white/80">
          {title}
          {many && <span className="ml-2 tabular-nums text-white/50">{current + 1} / {images.length}</span>}
        </DialogTitle>

        <div className="relative flex items-center justify-center">
          {open && (
            <img
              src={images[current]}
              alt={`${title} ${current + 1}`}
              className="max-h-[75vh] w-auto max-w-full rounded-md object-contain"
            />
          )}
          {many && (
            <>
              <button
                type="button"
                onClick={() => go(-1)}
                aria-label={t('Previous image', 'Gambar sebelumnya')}
                className="absolute left-1 top-1/2 -translate-y-1/2 rounded-full bg-black/60 p-2 text-white hover:bg-black/80"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={() => go(1)}
                aria-label={t('Next image', 'Gambar berikutnya')}
                className="absolute right-1 top-1/2 -translate-y-1/2 rounded-full bg-black/60 p-2 text-white hover:bg-black/80"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            </>
          )}
        </div>

        {many && (
          <div className="flex justify-center gap-2">
            {images.map((url, i) => (
              <button
                key={url}
                type="button"
                onClick={() => onIndexChange(i)}
                aria-label={t(`Image ${i + 1}`, `Gambar ${i + 1}`)}
                aria-current={i === current}
                className={cn('h-12 w-16 overflow-hidden rounded border-2', i === current ? 'border-white' : 'border-transparent opacity-60 hover:opacity-100')}
              >
                <img src={url} alt="" className="h-full w-full object-cover" />
              </button>
            ))}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
