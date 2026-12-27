'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { MapPin, Briefcase, Star, Link as LinkIcon, MessageCircle, CalendarClock, GraduationCap } from 'lucide-react';
import Link from 'next/link';
import { AppShell } from '@/components/app-shell';
import { LoadData } from '@/components/load-data';
import { useAuth } from '@/components/auth-provider';
import { useLang } from '@/components/language-provider';
import { ShareButton } from '@/components/share-button';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

import { useDirectoryDetailControllers } from '@/features/directory/controllers/directoryControllers';
import { MemberReviews } from '@/features/reviews/components/MemberReviews';

export default function DirectoryDetail() {
  const { user } = useAuth();
  const { t } = useLang();
  const params = useParams();
  const router = useRouter();

  const { fetchDirectoryDetail } = useDirectoryDetailControllers(params.id as string, Boolean(user));

  const profile = fetchDirectoryDetail.data ?? null;
  const loading = fetchDirectoryDetail.isPending;

  if (loading || !profile) {
    return (
      <AppShell>
        <LoadData
          minHeight="60vh"
          response={{
            isLoading: loading,
            isEmpty: !profile,
            emptyTitle: t('Profile not found.', 'Profil tidak ditemukan.'),
          }}
        />
      </AppShell>
    );
  }

  const isTalent = profile.is_talent && profile.talent_approved === 'approved';

  const Section = ({ title, children }: { title: string; children: React.ReactNode }) => (
    <section className="rounded-lg border border-border bg-card p-5">
      <h2 className="mb-3 font-display text-lg font-semibold tracking-tight">{title}</h2>
      {children}
    </section>
  );
  const exps = profile.experiences ?? [];
  const skills = profile.user_skills ?? [];

  return (
    <AppShell>
      <div className="page-container mx-auto max-w-3xl space-y-3 px-4 py-6 sm:px-6">
        {/* Top card: banner, round photo overlapping it, then name, headline, place and actions */}
        <section className="overflow-hidden rounded-lg border border-border bg-card">
          <div className="h-28 bg-gradient-to-r from-primary/30 to-primary/10 sm:h-36" />
          <div className="px-5 pb-5">
            <div className="-mt-12 flex items-end justify-between sm:-mt-16">
              <div className="flex h-24 w-24 items-center justify-center overflow-hidden rounded-full border-4 border-card bg-muted text-3xl font-bold sm:h-32 sm:w-32">
                {profile.avatar_url ? (
                  <img src={profile.avatar_url} alt={profile.full_name ?? ''} className="h-full w-full object-cover" />
                ) : (
                  profile.full_name?.charAt(0)?.toUpperCase() ?? '?'
                )}
              </div>
              <ShareButton url={`/app/directory/${profile.id}`} title={`${profile.full_name ?? 'Member'} — MasmasIT`} text={t('IT practitioner on MasmasIT', 'Praktisi IT di MasmasIT')} />
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <h1 className="font-display text-2xl font-semibold tracking-tight">{profile.full_name ?? 'Anonymous'}</h1>
              {isTalent && <Badge className="gap-1"><Star className="h-3 w-3" /> Talent</Badge>}
              {profile.is_coach && profile.coach_approved === 'approved' && <Badge variant="secondary" className="gap-1"><GraduationCap className="h-3 w-3" /> Coach</Badge>}
            </div>
            {profile.current_job_status && <p className="mt-0.5 text-sm">{profile.current_job_status}</p>}
            {profile.location && <p className="mt-1 flex items-center gap-1 text-sm text-muted-foreground"><MapPin className="h-3.5 w-3.5" /> {profile.location}</p>}
            <div className="mt-4 flex flex-wrap gap-2">
              {isTalent && <Link href={`/app/talents/${profile.id}`}><Button size="sm" className="gap-2"><CalendarClock className="h-3.5 w-3.5" /> {t('Book Session', 'Pesan Sesi')}</Button></Link>}
              {profile.whatsapp && <a href={`https://wa.me/${profile.whatsapp.replace(/\D/g, '')}`} target="_blank" rel="noreferrer"><Button variant="outline" size="sm" className="gap-2"><MessageCircle className="h-3.5 w-3.5" /> WhatsApp</Button></a>}
              {profile.linkedin_url && <a href={profile.linkedin_url} target="_blank" rel="noreferrer"><Button variant="outline" size="sm" className="gap-2"><LinkIcon className="h-3.5 w-3.5" /> LinkedIn</Button></a>}
            </div>
          </div>
        </section>

        {profile.bio && <Section title={t('About', 'Tentang')}><p className="whitespace-pre-line text-sm leading-relaxed">{profile.bio}</p></Section>}

        {exps.length > 0 && (
          <Section title={t('Experience', 'Pengalaman')}>
            <ul className="space-y-4">
              {exps.map((exp) => (
                <li key={exp.id} className="flex gap-3">
                  <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground"><Briefcase className="h-5 w-5" /></span>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold">{exp.position}</p>
                    <p className="text-sm">{exp.company}</p>
                    <p className="text-xs text-muted-foreground">{exp.start_date} — {exp.end_date ?? t('Present', 'Sekarang')}</p>
                    {exp.description && <p className="mt-1.5 whitespace-pre-line text-sm text-muted-foreground">{exp.description}</p>}
                  </div>
                </li>
              ))}
            </ul>
          </Section>
        )}

        {skills.length > 0 && (
          <Section title={t('Skills', 'Skill')}>
            <ul className="divide-y divide-border">
              {skills.map((us, i) => (
                <li key={i} className="flex items-center justify-between gap-3 py-2.5">
                  <span className="text-sm font-medium">{us.skills?.name}</span>
                  <span className="text-xs capitalize text-muted-foreground">{us.level}</span>
                </li>
              ))}
            </ul>
          </Section>
        )}

        <MemberReviews userId={profile.id} />
      </div>
    </AppShell>
  );
}
