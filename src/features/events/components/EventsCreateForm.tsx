'use client';

import { Loader2, Plus, Trash2, Users } from 'lucide-react';

import { useLang } from '@/components/language-provider';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';

export interface EventsFormValues {
  title: string;
  description: string;
  event_type: string;
  location: string;
  event_date: string;
  max_capacity: string;
  is_paid: boolean;
  price: string;
  region_id: string;
  /** Gathering (migration 043): paid meetup with ticket packages and an optional partner. */
  event_kind?: 'event' | 'gathering';
  partner_name?: string;
  partner_url?: string;
  packages?: EventsPackageDraft[];
}

export interface EventsPackageDraft {
  name: string;
  description: string;
  price: string;
  quota: string;
}

export const EVENTS_DEFAULT_PACKAGES: EventsPackageDraft[] = [
  { name: 'Tiket saja', description: 'Masuk + sesi diskusi & networking', price: '50000', quota: '30' },
  { name: 'Tiket + makan & minum', description: 'Termasuk makan dan minum', price: '120000', quota: '20' },
];

/** Problems with a gathering's packages and partner, or null when they are valid. */
export const getEventsGatheringError = (values: EventsFormValues): string | null => {
  if (values.event_kind !== 'gathering') return null;
  const packages = values.packages ?? [];
  if (packages.length === 0) return 'Tambahkan minimal satu paket tiket.';
  for (const p of packages) {
    if (!p.name.trim()) return 'Setiap paket butuh nama.';
    if (!(Number.parseInt(p.price, 10) >= 0)) return 'Harga paket tidak valid.';
    if (!(Number.parseInt(p.quota, 10) >= 1)) return 'Kuota paket minimal 1.';
  }
  if (values.partner_url?.trim() && !/^https:\/\/\S+$/.test(values.partner_url.trim())) return 'Link partner harus diawali https://';
  return null;
};

const EVENT_TYPES = ['meetup', 'workshop', 'hackathon', 'conference'];

/**
 * The host-an-event composer. Split out of EventsList so the browse page
 * isn't carrying a nine-field form, and so every required field can state
 * that it is required in one place.
 */
export function EventsCreateForm({
  values,
  regions,
  saving,
  onEditEvents,
  onSubmitEvents,
  onClearEvents,
  mode = 'create',
}: Readonly<{
  mode?: 'create' | 'edit';
  values: EventsFormValues;
  regions: { id: string; name: string }[];
  saving: boolean;
  onEditEvents: (patch: Partial<EventsFormValues>) => void;
  onSubmitEvents: () => void;
  onClearEvents: () => void;
}>) {
  const { t } = useLang();

  const isGathering = values.event_kind === 'gathering';
  const gatheringError = getEventsGatheringError(values);
  const packages = values.packages ?? [];
  const editPackage = (index: number, patch: Partial<EventsPackageDraft>) =>
    onEditEvents({ packages: packages.map((p, i) => (i === index ? { ...p, ...patch } : p)) });

  const isIncomplete =
    Boolean(gatheringError) ||
    !values.title.trim() ||
    !values.description.trim() ||
    !values.location.trim() ||
    !values.event_date ||
    !values.region_id;

  return (
    <Card className="mb-8 border-dashed">
      <CardHeader>
        <CardTitle className="font-display text-xl">
          {mode === 'edit' ? t('Edit event', 'Ubah event') : t('Host an event', 'Adakan event')}
        </CardTitle>
        <CardDescription>
          {mode === 'edit'
            ? t('Attendees see the changes on the event page.', 'Peserta melihat perubahan di halaman event.')
            : t('A meetup, workshop or hackathon — an admin reviews it before it goes live.', 'Meetup, workshop, atau hackathon — admin meninjau sebelum tayang.')}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        {mode === 'create' && (
          <div className="space-y-2">
            <Label>{t('Kind', 'Jenis')}</Label>
            <div className="grid gap-2 sm:grid-cols-2">
              {([
                { kind: 'event', title: t('Community event', 'Event komunitas'), hint: t('Meetup, workshop, hackathon. Free or one price.', 'Meetup, workshop, hackathon. Gratis atau satu harga.') },
                { kind: 'gathering', title: t('MasmasIT Gathering', 'Gathering MasmasIT'), hint: t('Paid meetup with ticket packages (e.g. + food & drinks), discussion and networking.', 'Meetup berbayar dengan paket tiket (mis. + makan & minum), diskusi dan networking.') },
              ] as const).map((option) => (
                <button
                  key={option.kind}
                  type="button"
                  onClick={() =>
                    onEditEvents(
                      option.kind === 'gathering'
                        ? { event_kind: 'gathering', event_type: 'meetup', is_paid: true, packages: packages.length ? packages : EVENTS_DEFAULT_PACKAGES }
                        : { event_kind: 'event' }
                    )
                  }
                  aria-pressed={(values.event_kind ?? 'event') === option.kind}
                  className={`rounded-lg border p-3 text-left transition-colors ${(values.event_kind ?? 'event') === option.kind ? 'border-primary bg-primary/5' : 'border-border hover:bg-muted/40'}`}
                >
                  <p className="text-sm font-medium">{option.title}</p>
                  <p className="mt-0.5 text-xs text-muted-foreground">{option.hint}</p>
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="space-y-2">
          <Label htmlFor="event-title">{t('Event title', 'Judul event')}</Label>
          <Input
            id="event-title"
            value={values.title}
            onChange={(event) => onEditEvents({ title: event.target.value })}
            placeholder={t('Bandung UX Meetup', 'Bandung UX Meetup')}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="event-description">{t('Description', 'Deskripsi')}</Label>
          <Textarea
            id="event-description"
            value={values.description}
            onChange={(event) => onEditEvents({ description: event.target.value })}
            placeholder={t('What is this event about?', 'Tentang apa event ini?')}
            className="min-h-[100px]"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="event-type">{t('Event type', 'Tipe event')}</Label>
            <Select value={values.event_type} onValueChange={(value) => onEditEvents({ event_type: value })}>
              <SelectTrigger id="event-type" className="capitalize"><SelectValue /></SelectTrigger>
              <SelectContent>
                {EVENT_TYPES.map((type) => (
                  <SelectItem key={type} value={type} className="capitalize">{type}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="event-region">{t('Region', 'Wilayah')}</Label>
            <Select value={values.region_id} onValueChange={(value) => onEditEvents({ region_id: value })}>
              <SelectTrigger id="event-region">
                <SelectValue placeholder={t('Select region…', 'Pilih wilayah…')} />
              </SelectTrigger>
              <SelectContent>
                {regions.map((region) => (
                  <SelectItem key={region.id} value={region.id}>{region.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="event-location">{t('Location', 'Lokasi')}</Label>
            <Input
              id="event-location"
              value={values.location}
              onChange={(event) => onEditEvents({ location: event.target.value })}
              placeholder={t('Venue name, city', 'Nama tempat, kota')}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="event-date">{t('Date & time', 'Tanggal & waktu')}</Label>
            <Input
              id="event-date"
              type="datetime-local"
              value={values.event_date}
              onChange={(event) => onEditEvents({ event_date: event.target.value })}
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="event-capacity">{t('Max capacity', 'Kapasitas maks')}</Label>
            <Input
              id="event-capacity"
              type="number"
              min="1"
              inputMode="numeric"
              value={values.max_capacity}
              onChange={(event) => onEditEvents({ max_capacity: event.target.value })}
              placeholder="50"
            />
          </div>
          {values.is_paid && !isGathering && (
            <div className="space-y-2">
              <Label htmlFor="event-price">{t('Price (IDR)', 'Harga (IDR)')}</Label>
              <Input
                id="event-price"
                type="number"
                min="0"
                inputMode="numeric"
                value={values.price}
                onChange={(event) => onEditEvents({ price: event.target.value })}
                placeholder="100000"
              />
            </div>
          )}
        </div>

        {isGathering && mode === 'create' && (
          <div className="space-y-3 rounded-lg border border-border p-4">
            <div>
              <p className="text-sm font-medium">{t('Ticket packages', 'Paket tiket')}</p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {t('Attendees pick one package and pay by QRIS. Packages cannot be changed after the gathering is created.', 'Peserta memilih satu paket dan membayar lewat QRIS. Paket tidak bisa diubah setelah gathering dibuat.')}
              </p>
            </div>
            {packages.map((pkg, index) => (
              <div key={index} className="grid gap-2 rounded-md border border-border/60 p-3 sm:grid-cols-[1fr_8rem_6rem_auto]">
                <div className="space-y-1">
                  <Input aria-label={t('Package name', 'Nama paket')} value={pkg.name} maxLength={80} onChange={(e) => editPackage(index, { name: e.target.value })} placeholder={t('Package name', 'Nama paket')} />
                  <Input aria-label={t('What is included', 'Yang didapat')} value={pkg.description} maxLength={300} onChange={(e) => editPackage(index, { description: e.target.value })} placeholder={t('What is included', 'Yang didapat')} className="text-xs" />
                </div>
                <Input aria-label={t('Price (IDR)', 'Harga (IDR)')} type="number" min="0" inputMode="numeric" value={pkg.price} onChange={(e) => editPackage(index, { price: e.target.value })} placeholder="50000" />
                <div className="relative">
                  <Users className="pointer-events-none absolute left-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                  <Input aria-label={t('Quota', 'Kuota')} type="number" min="1" inputMode="numeric" value={pkg.quota} onChange={(e) => editPackage(index, { quota: e.target.value })} className="pl-7" placeholder="30" />
                </div>
                <Button type="button" variant="ghost" size="icon" aria-label={t('Remove package', 'Hapus paket')} onClick={() => onEditEvents({ packages: packages.filter((_, i) => i !== index) })} disabled={packages.length <= 1}>
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            ))}
            {packages.length < 5 && (
              <Button type="button" variant="outline" size="sm" className="gap-1" onClick={() => onEditEvents({ packages: [...packages, { name: '', description: '', price: '', quota: '' }] })}>
                <Plus className="h-3.5 w-3.5" /> {t('Add package', 'Tambah paket')}
              </Button>
            )}
          </div>
        )}

        {isGathering && (
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="event-partner">{t('Partner / co-host (optional)', 'Partner / co-host (opsional)')}</Label>
              <Input id="event-partner" value={values.partner_name ?? ''} maxLength={80} onChange={(e) => onEditEvents({ partner_name: e.target.value })} placeholder="Prspectiv" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="event-partner-url">{t('Partner link (optional)', 'Link partner (opsional)')}</Label>
              <Input id="event-partner-url" type="url" value={values.partner_url ?? ''} maxLength={300} onChange={(e) => onEditEvents({ partner_url: e.target.value })} placeholder="https://" />
            </div>
          </div>
        )}

        {!isGathering && (
        <div className="flex items-center justify-between gap-4 rounded-lg border border-border p-4">
          <div>
            <Label htmlFor="event-paid" className="text-sm font-medium">{t('Paid event', 'Event berbayar')}</Label>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {t('Attendees pay a fee to register.', 'Peserta membayar biaya untuk mendaftar.')}
            </p>
          </div>
          <Switch
            id="event-paid"
            checked={values.is_paid}
            onCheckedChange={(value) => onEditEvents({ is_paid: value })}
          />
        </div>
        )}

        <div className="flex flex-wrap items-center gap-3 border-t border-border pt-4">
          <Button onClick={onSubmitEvents} disabled={saving || isIncomplete} className="gap-2">
            {saving && <Loader2 className="h-4 w-4 animate-spin" />}
            {mode === 'edit' ? t('Save changes', 'Simpan perubahan') : t('Create event', 'Buat event')}
          </Button>
          <Button variant="ghost" onClick={onClearEvents}>{t('Cancel', 'Batal')}</Button>
          {isIncomplete && (
            <p className="text-xs text-muted-foreground">
              {gatheringError ?? t('Title, description, location, date and region are required.', 'Judul, deskripsi, lokasi, tanggal, dan wilayah wajib diisi.')}
            </p>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
