'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Briefcase, Calendar, Code2, GraduationCap, Loader2, Trophy, type LucideIcon } from 'lucide-react';
import { toast } from 'sonner';

import { useAuth } from '@/components/auth-provider';
import { useLang } from '@/components/language-provider';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { useCoachControllers } from '@/features/coach/controllers/coachControllers';
import { EVENTS_DEFAULT_PACKAGES, EventsCreateForm, getEventsGatheringError } from '@/features/events/components/EventsCreateForm';
import type { EventsFormValues } from '@/features/events/components/EventsCreateForm';
import { useEventsControllers } from '@/features/events/controllers/eventsControllers';
import { JobsPostingFields } from '@/features/jobs/components/JobsPostingFields';
import type { JobsPostingValues } from '@/features/jobs/components/JobsPostingFields';
import { usePostJobControllers } from '@/features/jobs/controllers/jobsControllers';
import { useJobsReferenceControllers } from '@/features/jobs/controllers/jobsEditControllers';
import { ProjectsPostForm } from '@/features/projects/components/ProjectsPostForm';
import type { ProjectsFormValues } from '@/features/projects/components/ProjectsPostForm';
import { useProjectsControllers } from '@/features/projects/controllers/projectsControllers';
import { useSpotlightControllers } from '@/features/spotlight/controllers/spotlightControllers';

/* Create a post. One dialog, five kinds. Each kind uses the fields and the saving
   code of its own existing form, so nothing new is stored; only the setting is new. */

export type PostKind = 'spotlight' | 'project' | 'job' | 'event' | 'course';

export const POST_KINDS: { key: PostKind; icon: LucideIcon; en: string; id: string }[] = [
  { key: 'spotlight', icon: Trophy, en: 'Spotlight', id: 'Spotlight' },
  { key: 'project', icon: Code2, en: 'Project', id: 'Proyek' },
  { key: 'job', icon: Briefcase, en: 'Job', id: 'Lowongan' },
  { key: 'event', icon: Calendar, en: 'Event', id: 'Event' },
  { key: 'course', icon: GraduationCap, en: 'Course', id: 'Kursus' },
];

const initials = (name: string | null | undefined) =>
  (name ?? '').split(' ').slice(0, 2).map((w) => w[0]).join('').toUpperCase() || 'M';

const EMPTY_PROJECT: ProjectsFormValues = { title: '', description: '', budget_min: '', budget_max: '', deadline: '' };
const EMPTY_JOB: JobsPostingValues = { title: '', description: '', location: '', job_type: 'full-time', salary_min: '', salary_max: '', deadline: '', skills: [] };
const EMPTY_EVENT: EventsFormValues = {
  title: '', description: '', event_type: 'meetup', location: '', event_date: '',
  max_capacity: '50', is_paid: false, price: '0', region_id: '',
};

function Blocked({ children, href, cta }: { children: React.ReactNode; href: string; cta: string }) {
  return (
    <div className="rounded-md border border-dashed border-border p-5 text-sm text-muted-foreground">
      <p>{children}</p>
      <Button asChild size="sm" variant="outline" className="mt-3"><Link href={href}>{cta}</Link></Button>
    </div>
  );
}

function SpotlightForm({ onDone }: { onDone: () => void }) {
  const { user } = useAuth();
  const { t } = useLang();
  const { storeSpotlight, fetchSpotlightAgenciesOwned } = useSpotlightControllers(user?.id);
  const [form, setForm] = useState({ title: '', description: '', link_url: '', as: 'solo_builder' as 'solo_builder' | 'agency', agency_id: '' });
  const agencies = fetchSpotlightAgenciesOwned.data ?? [];

  const submit = async () => {
    if (!user) return;
    if (!form.title.trim() || !form.description.trim()) {
      toast.error(t('Please fill in a title and description', 'Isi judul dan deskripsi'));
      return;
    }
    if (form.as === 'agency' && !form.agency_id) {
      toast.error(t('Choose the agency', 'Pilih agency-nya'));
      return;
    }
    try {
      await storeSpotlight.mutateAsync({
        user_id: user.id,
        title: form.title.trim(),
        description: form.description.trim(),
        link_url: form.link_url.trim() || null,
        source_type: form.as,
        agency_id: form.as === 'agency' ? form.agency_id : null,
      });
    } catch {
      toast.error(t('Failed to submit', 'Gagal mengirim'));
      return;
    }
    toast.success(t('Posted to Spotlight', 'Terposting di Spotlight'));
    onDone();
  };

  return (
    <div className="space-y-4">
      <div className="space-y-1.5"><Label htmlFor="sp-title">{t('Title', 'Judul')}</Label><Input id="sp-title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></div>
      <div className="space-y-1.5"><Label htmlFor="sp-desc">{t('Description', 'Deskripsi')}</Label><Textarea id="sp-desc" className="min-h-[120px]" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
      <div className="space-y-1.5"><Label htmlFor="sp-link">{t('Link (optional)', 'Tautan (opsional)')}</Label><Input id="sp-link" value={form.link_url} onChange={(e) => setForm({ ...form, link_url: e.target.value })} placeholder="https://…" /></div>
      {agencies.length > 0 && (
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label>{t('Post as', 'Posting sebagai')}</Label>
            <Select value={form.as} onValueChange={(v) => setForm({ ...form, as: v as 'solo_builder' | 'agency' })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="solo_builder">{t('Solo builder', 'Solo Builder')}</SelectItem>
                <SelectItem value="agency">{t('Agency', 'Agency')}</SelectItem>
              </SelectContent>
            </Select>
          </div>
          {form.as === 'agency' && (
            <div className="space-y-1.5">
              <Label>{t('Agency', 'Agency')}</Label>
              <Select value={form.agency_id} onValueChange={(v) => setForm({ ...form, agency_id: v })}>
                <SelectTrigger><SelectValue placeholder={t('Choose', 'Pilih')} /></SelectTrigger>
                <SelectContent>{agencies.map((a) => <SelectItem key={a.id} value={a.id}>{a.name}</SelectItem>)}</SelectContent>
              </Select>
            </div>
          )}
        </div>
      )}
      <Button onClick={submit} disabled={storeSpotlight.isPending} className="w-full gap-2">
        {storeSpotlight.isPending && <Loader2 className="h-4 w-4 animate-spin" />} {t('Post', 'Posting')}
      </Button>
    </div>
  );
}

function ProjectForm({ onDone }: { onDone: () => void }) {
  const { user } = useAuth();
  const { t } = useLang();
  const { storeProjects } = useProjectsControllers();
  const [values, setValues] = useState<ProjectsFormValues>(EMPTY_PROJECT);
  const num = (v: string) => (v ? Number.parseInt(v, 10) : null);

  const submit = async () => {
    if (!user) return;
    try {
      await storeProjects.mutateAsync({
        user_id: user.id, title: values.title, description: values.description,
        budget_min: num(values.budget_min), budget_max: num(values.budget_max), deadline: values.deadline || null,
      });
    } catch {
      toast.error(t('Failed to post project', 'Gagal memposting proyek'));
      return;
    }
    toast.success(t('Project posted', 'Proyek diposting'));
    onDone();
  };
  return <ProjectsPostForm values={values} saving={storeProjects.isPending} onEditProjects={(p) => setValues((v) => ({ ...v, ...p }))} onSubmitProjects={submit} onClearProjects={onDone} />;
}

function JobForm({ onDone }: { onDone: () => void }) {
  const { user } = useAuth();
  const { t } = useLang();
  const { fetchJobsCompany, storeJobsPosting } = usePostJobControllers(user?.id);
  const { fetchJobsTypes, fetchJobsLocations, fetchJobsSkillsCatalog } = useJobsReferenceControllers(true);
  const [values, setValues] = useState<JobsPostingValues>(EMPTY_JOB);
  const company = fetchJobsCompany.data ?? null;

  if (fetchJobsCompany.isPending) return <div className="flex justify-center py-8"><Loader2 className="h-5 w-5 animate-spin text-primary" /></div>;
  if (!company || company.approval_status !== 'approved') {
    return <Blocked href="/app/jobs/post" cta={t('Register a company', 'Daftarkan perusahaan')}>{t('Only an approved company can post a job.', 'Lowongan hanya bisa dipasang oleh perusahaan yang sudah disetujui.')}</Blocked>;
  }
  const submit = async () => {
    try {
      await storeJobsPosting.mutateAsync({
        company_id: company.id, title: values.title, description: values.description, location: values.location || null,
        job_type: values.job_type, salary_min: values.salary_min ? Number.parseInt(values.salary_min, 10) : null,
        salary_max: values.salary_max ? Number.parseInt(values.salary_max, 10) : null, deadline: values.deadline || null, skills: values.skills,
      });
    } catch {
      toast.error(t('Failed to post job', 'Gagal memposting lowongan'));
      return;
    }
    toast.success(t('Job posted!', 'Lowongan terposting!'));
    onDone();
  };
  return (
    <div className="space-y-4">
      <JobsPostingFields
        values={values}
        jobTypes={fetchJobsTypes.data ?? []}
        locations={fetchJobsLocations.data ?? []}
        skillsCatalog={fetchJobsSkillsCatalog.data ?? []}
        onEditJobsPosting={(p) => setValues((v) => ({ ...v, ...p }))}
      />
      <Button onClick={submit} disabled={storeJobsPosting.isPending || !values.title.trim() || !values.description.trim()} className="w-full gap-2">
        {storeJobsPosting.isPending && <Loader2 className="h-4 w-4 animate-spin" />} {t('Post', 'Posting')}
      </Button>
    </div>
  );
}

function EventForm({ onDone }: { onDone: () => void }) {
  const { user } = useAuth();
  const { t } = useLang();
  const { fetchEventsRegions, storeEvents } = useEventsControllers();
  const [form, setForm] = useState<EventsFormValues>(EMPTY_EVENT);

  const submit = async () => {
    if (!user) return;
    const gatheringError = getEventsGatheringError(form);
    if (gatheringError) {
      toast.error(gatheringError);
      return;
    }
    const isGathering = form.event_kind === 'gathering';
    const packages = isGathering
      ? (form.packages ?? EVENTS_DEFAULT_PACKAGES).map((p, i) => ({
          name: p.name.trim(), description: p.description.trim() || null,
          price: Number.parseInt(p.price, 10) || 0, quota: Number.parseInt(p.quota, 10) || 1, sort_order: i,
        }))
      : [];
    const cheapest = packages.length ? Math.min(...packages.map((p) => p.price)) : 0;
    try {
      await storeEvents.mutateAsync({
        ...(isGathering
          ? {
              event_kind: 'gathering' as const, partner_name: form.partner_name?.trim() || null, partner_url: form.partner_url?.trim() || null, packages,
              max_capacity: packages.reduce((sum, p) => sum + p.quota, 0), is_paid: packages.some((p) => p.price > 0), price: cheapest,
            }
          : { max_capacity: Number.parseInt(form.max_capacity, 10) || 50, is_paid: form.is_paid, price: form.is_paid ? Number.parseInt(form.price, 10) || 0 : null }),
        created_by: user.id, title: form.title, description: form.description, event_type: form.event_type,
        location: form.location, event_date: new Date(form.event_date).toISOString(), region_id: form.region_id,
      } as Parameters<typeof storeEvents.mutateAsync>[0]);
    } catch {
      toast.error(t('Failed to create event', 'Gagal membuat event'));
      return;
    }
    toast.success(t('Event submitted — an admin reviews it before it goes live.', 'Event terkirim — admin meninjau sebelum tayang.'));
    onDone();
  };
  return <EventsCreateForm values={form} regions={fetchEventsRegions.data ?? []} saving={storeEvents.isPending} onEditEvents={(p) => setForm((v) => ({ ...v, ...p }))} onSubmitEvents={submit} onClearEvents={onDone} />;
}

function CourseForm({ onDone }: { onDone: () => void }) {
  const { user, profile } = useAuth();
  const { t } = useLang();
  const { storeCoachCourses } = useCoachControllers(user?.id);
  const [form, setForm] = useState({ title: '', description: '', level: 'beginner', category: '', price: '0' });

  if (profile?.coach_approved !== 'approved') {
    return <Blocked href="/app/coach" cta={t('Become a coach', 'Jadi coach')}>{t('Only an approved coach can create a course.', 'Kursus hanya bisa dibuat oleh coach yang sudah disetujui.')}</Blocked>;
  }
  const submit = async () => {
    if (!user) return;
    try {
      await storeCoachCourses.mutateAsync({
        coach_id: user.id, title: form.title.trim(), description: form.description.trim(), level: form.level,
        category: form.category.trim() || null, price: Number.parseInt(form.price, 10) || 0, status: 'active',
      });
    } catch {
      toast.error(t('Failed to create course', 'Gagal membuat kursus'));
      return;
    }
    toast.success(t('Course created!', 'Kursus dibuat!'));
    onDone();
  };
  return (
    <div className="space-y-4">
      <div className="space-y-1.5"><Label htmlFor="co-title">{t('Title', 'Judul')}</Label><Input id="co-title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></div>
      <div className="space-y-1.5"><Label htmlFor="co-desc">{t('Description', 'Deskripsi')}</Label><Textarea id="co-desc" className="min-h-[120px]" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="space-y-1.5">
          <Label>{t('Level', 'Level')}</Label>
          <Select value={form.level} onValueChange={(v) => setForm({ ...form, level: v })}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="beginner">{t('Beginner', 'Pemula')}</SelectItem>
              <SelectItem value="intermediate">{t('Intermediate', 'Menengah')}</SelectItem>
              <SelectItem value="advanced">{t('Advanced', 'Lanjutan')}</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1.5"><Label htmlFor="co-cat">{t('Category', 'Kategori')}</Label><Input id="co-cat" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} /></div>
        <div className="space-y-1.5"><Label htmlFor="co-price">{t('Price (IDR)', 'Harga (IDR)')}</Label><Input id="co-price" type="number" inputMode="numeric" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} /></div>
      </div>
      <Button onClick={submit} disabled={storeCoachCourses.isPending || !form.title.trim() || !form.description.trim()} className="w-full gap-2">
        {storeCoachCourses.isPending && <Loader2 className="h-4 w-4 animate-spin" />} {t('Post', 'Posting')}
      </Button>
    </div>
  );
}

export function CreatePostDialog({ open, kind, onOpenChange }: { open: boolean; kind: PostKind; onOpenChange: (open: boolean) => void }) {
  const { profile } = useAuth();
  const { t } = useLang();
  const queryClient = useQueryClient();
  const [current, setCurrent] = useState<PostKind>(kind);
  useEffect(() => { if (open) setCurrent(kind); }, [open, kind]);

  const done = () => {
    queryClient.invalidateQueries({ queryKey: ['ecosystem'] });
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] max-w-2xl gap-0 overflow-y-auto p-0">
        <div className="flex items-center gap-3 border-b border-border px-5 py-4">
          <Avatar className="h-10 w-10">
            <AvatarImage src={profile?.avatar_url ?? undefined} alt="" />
            <AvatarFallback>{initials(profile?.full_name)}</AvatarFallback>
          </Avatar>
          <div className="min-w-0">
            <DialogTitle className="truncate text-base">{profile?.full_name ?? t('Member', 'Member')}</DialogTitle>
            <DialogDescription className="text-xs">{t('Choose what you are posting', 'Pilih jenis postingan')}</DialogDescription>
          </div>
        </div>
        <div className="no-scrollbar flex gap-1.5 overflow-x-auto border-b border-border px-5 py-3" role="tablist" aria-label={t('Post type', 'Jenis postingan')}>
          {POST_KINDS.map((k) => (
            <button
              key={k.key}
              type="button"
              role="tab"
              aria-selected={current === k.key}
              onClick={() => setCurrent(k.key)}
              className={`flex shrink-0 items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${current === k.key ? 'bg-foreground text-background' : 'bg-muted text-muted-foreground hover:text-foreground'}`}
            >
              <k.icon className="h-3.5 w-3.5" aria-hidden /> {t(k.en, k.id)}
            </button>
          ))}
        </div>
        <div className="px-5 py-5">
          {current === 'spotlight' && <SpotlightForm onDone={done} />}
          {current === 'project' && <ProjectForm onDone={done} />}
          {current === 'job' && <JobForm onDone={done} />}
          {current === 'event' && <EventForm onDone={done} />}
          {current === 'course' && <CourseForm onDone={done} />}
        </div>
      </DialogContent>
    </Dialog>
  );
}
