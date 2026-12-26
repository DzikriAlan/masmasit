'use client';

import { friendlyError } from '@/shared/lib/friendlyError';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ShieldCheck, Loader2, Check, X, Users, Briefcase, Code2, GraduationCap, Star, TrendingUp, Settings, Calendar, FolderKanban, Ban, CreditCard, BarChart3, ExternalLink, RotateCcw, Building2, Eye, EyeOff } from 'lucide-react';
import { AppShell } from '@/components/app-shell';
import { useAuth } from '@/components/auth-provider';
import { useLang } from '@/components/language-provider';
import { Pager, usePagination } from '@/components/pager';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';
import { AnalyticsCharts } from '@/components/analytics-charts';

import type { DataAdminPayments } from '@/features/admin/types/adminTypes';
import { useAdminControllers } from '@/features/admin/controllers/adminControllers';
import AdminRoles from '@/features/admin/components/AdminRoles';
import AdminAuditLog from '@/features/admin/components/AdminAuditLog';
import AdminUserActivity from '@/features/admin/components/AdminUserActivity';
import AdminCatalog from '@/features/admin/components/AdminCatalog';
import AdminOnboarding from '@/features/admin/components/AdminOnboarding';
import AdminPlatformLimits from '@/features/admin/components/AdminPlatformLimits';
import AdminReferralSources from '@/features/admin/components/AdminReferralSources';
import AdminModeration from '@/features/admin/components/AdminModeration';
import AdminApplications from '@/features/admin/components/AdminApplications';
import AdminMembers from '@/features/admin/components/AdminMembers';
import AdminAgencies from '@/features/admin/components/AdminAgencies';
import AdminPayouts from '@/features/admin/components/AdminPayouts';
import AdminPayConfirmButton from '@/features/admin/components/AdminPayConfirmButton';
import AdminPaymentCases from '@/features/admin/components/AdminPaymentCases';
import { getWaitingLabel } from '@/features/admin/utils/payoutDeadline';
import { useAdminPaymentTelegramControllers } from '@/features/admin/controllers/adminControllers';
import { getQrisMerchantName, getQrisValidationError } from '@/shared/lib/qris';
import AdminApprovalSection from '@/features/admin/components/AdminApprovalSection';
import AdminWaSharing from '@/features/admin/components/AdminWaSharing';

const APPROVAL_KEYS = ['events', 'companies', 'agencies', 'teamCollabs', 'people'] as const;

const AGENCY_PROJECT_STATUSES = [
  { value: 'requested', en: 'Requested', id: 'Diajukan' },
  { value: 'in_review', en: 'In Review', id: 'Perlu Direview' },
  { value: 'approved', en: 'Approved', id: 'Disetujui' },
  { value: 'in_progress', en: 'In Progress', id: 'Dikerjakan' },
  { value: 'completed', en: 'Completed', id: 'Selesai' },
  { value: 'cancelled', en: 'Cancelled', id: 'Dibatalkan' },
] as const;

export default function AdminDashboard() {
  const { user, roles, loading } = useAuth();
  const { t } = useLang();
  const router = useRouter();
  const [authChecked, setAuthChecked] = useState(false);
  const [settingsForm, setSettingsForm] = useState<any>(null);
  // The QRIS text holds the merchant's real name and account: keep it blurred unless asked.
  const [showQris, setShowQris] = useState(false);
  // The approvals tab only shows what still needs a decision.
  const pendingOnly = true;
  const [openApprovals, setOpenApprovals] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (!loading) {
      if (!user || (!roles.includes('super_admin') && !roles.includes('regional_admin'))) {
        router.push('/app/dashboard');
      } else {
        setAuthChecked(true);
      }
    }
  }, [user, roles, loading, router]);

  const {
    fetchAdminSettings,
    fetchAdminStats,
    fetchAdminAgencyProjects,
    fetchAdminPayments,
    fetchAdminAnalytics,
    changeAdminCompanyApproval,
    changeAdminUserApproval,
    changeAdminSettings,
    changeAdminAgencyStatus,
    changeAdminPaymentPaid,
    changeAdminPaymentReset,
    fetchAdminApprovals,
    changeAdminEventApproval,
    changeAdminAgencyApproval,
    fetchAdminTeamCollabs,
    changeAdminTeamCollabsMatch,
    changeAdminTeamCollabsClose,
  } = useAdminControllers(authChecked, !pendingOnly);

  const isSuperAdmin = roles.includes('super_admin');
  const approvals = fetchAdminApprovals.data ?? null;
  const pendingEvents = approvals?.events ?? [];
  const pendingAgencies = approvals?.agencies ?? [];
  const teamCollabs = fetchAdminTeamCollabs.data ?? [];
  const openTeamCollabs = teamCollabs.filter((c) => c.status === 'open');
  const [matchDrafts, setMatchDrafts] = useState<Record<string, string>>({});


  // Companies and coach/talent applications come from the region-scoped
  // approvals endpoint; "Show all" asks it for the full history.
  const companies = approvals?.companies ?? [];
  const coaches = approvals?.people ?? [];
  const agencyProjects = fetchAdminAgencyProjects.data ?? [];
  const payments = fetchAdminPayments.data ?? [];
  const analyticsData = fetchAdminAnalytics.data ?? null;
  const stats = fetchAdminStats.data ?? { members: 0, jobs: 0, projects: 0, courses: 0, bookings: 0, agencyProjects: 0 };
  const savingSettings = changeAdminSettings.isPending;

  const visibleCompanies = pendingOnly
    ? companies.filter((c) => c.approval_status === 'pending')
    : companies;
  const visiblePeople = pendingOnly
    ? coaches.filter((c) => c.coach_approved === 'pending' || c.talent_approved === 'pending')
    : coaches;
  const approvalWaiting = pendingEvents.length + visibleCompanies.length + pendingAgencies.length + openTeamCollabs.length + visiblePeople.length;
  const allApprovalsOpen = APPROVAL_KEYS.every((key) => openApprovals[key]);
  const pagedEvents = usePagination(pendingEvents);
  const pagedCompanies = usePagination(visibleCompanies);
  const pagedAgencies = usePagination(pendingAgencies);
  const pagedTeamCollabs = usePagination(openTeamCollabs);
  const pagedPeople = usePagination(visiblePeople);
  const pagedPayments = usePagination(payments);
  const pagedAgencyProjects = usePagination(agencyProjects);


  // The fee form is edited in place, so it seeds from the fetched row once and
  // is then owned by the component until saved.
  const settings = settingsForm ?? fetchAdminSettings.data ?? null;
  const setSettings = setSettingsForm;

  useEffect(() => {
    if (fetchAdminSettings.data && !settingsForm) setSettingsForm(fetchAdminSettings.data);
  }, [fetchAdminSettings.data, settingsForm]);

  const { storeAdminPaymentTelegram } = useAdminPaymentTelegramControllers();
  const submitPaymentTelegram = async (row: DataAdminPayments) => {
    if (!row.checkoutId) return;
    try {
      await storeAdminPaymentTelegram.mutateAsync(row.checkoutId);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t('Telegram send failed', 'Gagal mengirim Telegram'));
      return;
    }
    toast.success(t('Sent to Telegram', 'Terkirim ke Telegram'));
  };

  const modifyPaymentPaid = async (row: DataAdminPayments) => {
    try {
      await changeAdminPaymentPaid.mutateAsync({ table: row.table, id: row.id, subField: row.subField });
    } catch {
      toast.error(t('Failed to mark as paid', 'Gagal menandai lunas'));
      return;
    }
    toast.success('Payment marked as paid');
  };

  const modifyPaymentReset = async (row: DataAdminPayments) => {
    try {
      await changeAdminPaymentReset.mutateAsync({ table: row.table, id: row.id, subField: row.subField });
    } catch {
      toast.error(t('Failed to reset', 'Gagal mereset'));
      return;
    }
    toast.success('Payment reset');
  };

  const modifyCompanyApproval = async (id: string, status: string) => {
    try {
      await changeAdminCompanyApproval.mutateAsync({ id, status });
    } catch {
      toast.error(t('Failed to update', 'Gagal memperbarui'));
      return;
    }
    toast.success(`Company ${status}`);
  };

  const modifyUserApproval = async (id: string, field: 'coach_approved' | 'talent_approved', status: string) => {
    try {
      await changeAdminUserApproval.mutateAsync({ id, field, status });
    } catch {
      toast.error(t('Failed to update', 'Gagal memperbarui'));
      return;
    }
    toast.success(`${field.includes('coach') ? 'Coach' : 'Talent'} ${status}`);
  };

  const saveSettings = async () => {
    const qris = settings.qris_payload?.trim() || null;
    const qrisError = qris ? getQrisValidationError(qris) : null;
    if (qrisError) {
      toast.error(qrisError);
      return;
    }
    try {
      await changeAdminSettings.mutateAsync({
        id: settings.id,
        settings: {
          talent_admin_fee_percentage: parseFloat(settings.talent_admin_fee_percentage),
          agency_admin_fee_percentage: parseFloat(settings.agency_admin_fee_percentage),
          agency_revenue_share_percentage: parseFloat(settings.agency_revenue_share_percentage),
          job_fee_active: settings.job_fee_active,
          project_fee_active: settings.project_fee_active,
          lms_fee_active: settings.lms_fee_active,
          event_fee_active: settings.event_fee_active,
          goakal_bookings_url: settings.goakal_bookings_url ?? null,
          goakal_agency_url: settings.goakal_agency_url ?? null,
          goakal_courses_url: settings.goakal_courses_url ?? null,
          goakal_events_url: settings.goakal_events_url ?? null,
          qris_payload: qris,
          qris_merchant_name: settings.qris_merchant_name?.trim() || (qris ? getQrisMerchantName(qris) : null),
          course_admin_fee_percentage: parseFloat(settings.course_admin_fee_percentage),
          event_admin_fee_percentage: parseFloat(settings.event_admin_fee_percentage),
          gathering_admin_fee_percentage: parseFloat(settings.gathering_admin_fee_percentage),
        },
      });
    } catch {
      toast.error(t('Failed to save settings', 'Gagal menyimpan pengaturan'));
      return;
    }
    toast.success('Settings saved!');
  };

  const modifyAgencyStatus = async (id: string, status: string) => {
    try {
      await changeAdminAgencyStatus.mutateAsync({ id, status });
    } catch {
      toast.error(t('Failed to update status', 'Gagal memperbarui status'));
      return;
    }
    toast.success(`Status updated to ${status.replace('_', ' ')}`);
  };

  const modifyEventApproval = async (id: string, status: string) => {
    try {
      await changeAdminEventApproval.mutateAsync({ id, status });
    } catch {
      toast.error(t('Failed to update event', 'Gagal memperbarui event'));
      return;
    }
    toast.success(`Event ${status}`);
  };

  const modifyAgencyApproval = async (id: string, status: string) => {
    try {
      await changeAdminAgencyApproval.mutateAsync({ id, status });
    } catch {
      toast.error(t('Failed to update agency', 'Gagal memperbarui agency'));
      return;
    }
    toast.success(`Agency ${status}`);
  };

  // REST.md Bagian 6.2: the human-in-the-loop step — this is the only place
  // a Team Collabs listing can become "Matched" (see guard_team_collabs_match
  // in migration 015, and the /admin/team-collabs/[id] route it protects).
  const modifyTeamCollabsMatch = async (id: string) => {
    const matchedWith = matchDrafts[id]?.trim();
    if (!matchedWith) {
      toast.error(t('Enter who this team was matched with', 'Isi siapa yang dipasangkan dengan tim ini'));
      return;
    }
    try {
      await changeAdminTeamCollabsMatch.mutateAsync({ id, matchedWith });
    } catch {
      toast.error(t('Failed to mark as matched', 'Gagal menandai sudah dicocokkan'));
      return;
    }
    setMatchDrafts((d) => ({ ...d, [id]: '' }));
    toast.success(t('Marked as matched — both sides now see the WhatsApp hand-off', 'Ditandai matched — kedua pihak kini melihat hand-off WhatsApp'));
  };

  // TC-14-07: take a listing off the board without matching it.
  const modifyTeamCollabsClose = async (id: string) => {
    try {
      await changeAdminTeamCollabsClose.mutateAsync(id);
    } catch (error) {
      toast.error(friendlyError(error, t, t('Failed to close listing', 'Gagal menutup listing')));
      return;
    }
    toast.success(t('Listing closed', 'Listing ditutup'));
  };

  if (loading || !authChecked) return <AppShell><div className="flex justify-center py-20"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div></AppShell>;

  return (
    <AppShell>
      <div className="page-container mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-8 flex items-center gap-3">
          <ShieldCheck className="h-8 w-8 text-primary" />
          <div>
            <h1 className="font-display text-3xl font-semibold">{t('Admin Panel', 'Panel Admin')}</h1>
            <p className="text-muted-foreground">{t('Manage approvals, fees, and platform settings.', 'Kelola approval, biaya, dan pengaturan platform.')}</p>
          </div>
        </div>

        {/* Dashboard stats */}
        <div className="mb-8 grid gap-4 sm:grid-cols-3 lg:grid-cols-6">
          {[
            { label: t('Total Members', 'Total Member'), value: stats.members, icon: Users, color: 'text-blue-400' },
            { label: t('Active Jobs', 'Lowongan Aktif'), value: stats.jobs, icon: Briefcase, color: 'text-cyan-400' },
            { label: t('Active Projects', 'Proyek Aktif'), value: stats.projects, icon: Code2, color: 'text-violet-400' },
            { label: t('Active Courses', 'Kursus Aktif'), value: stats.courses, icon: GraduationCap, color: 'text-amber-400' },
            { label: t('Bookings (This Month)', 'Booking (Bulan Ini)'), value: stats.bookings, icon: Star, color: 'text-emerald-400' },
            { label: t('Agency Projects (This Month)', 'Proyek Agency (Bulan Ini)'), value: stats.agencyProjects, icon: TrendingUp, color: 'text-pink-400' },
          ].map((s) => (
            <Card key={s.label} className="glass">
              <CardContent className="p-4">
                <s.icon className={`mb-2 h-5 w-5 ${s.color}`} />
                <div className="text-xl font-bold">{s.value}</div>
                <div className="text-xs text-muted-foreground">{s.label}</div>
              </CardContent>
            </Card>
          ))}
        </div>

        <AdminReferralSources enabled={authChecked} />

        <Tabs defaultValue="approvals">
          {/* 13 tabs never fit at 375px: one scrollable row instead of a
              wrapped h-10 strip that spills over the content (TC-14-08). */}
          <TabsList className="mb-6 flex h-auto w-full justify-start overflow-x-auto overflow-y-hidden whitespace-nowrap [scrollbar-color:hsl(var(--muted-foreground)/0.25)_transparent] [scrollbar-width:thin] [&>button]:shrink-0">
            <TabsTrigger value="approvals">{t('Approvals', 'Approval')}</TabsTrigger>
            <TabsTrigger value="payments">{t('Payments', 'Pembayaran')}</TabsTrigger>
            <TabsTrigger value="applications">{t('Applications', 'Lamaran')}</TabsTrigger>
            <TabsTrigger value="members">{t('Members', 'Member')}</TabsTrigger>
            <TabsTrigger value="agency">{t('Agency Projects', 'Proyek Agency')}</TabsTrigger>
            <TabsTrigger value="analytics">{t('Analytics', 'Analitik')}</TabsTrigger>
            <TabsTrigger value="users">{t('User Activity', 'Aktivitas User')}</TabsTrigger>
            <TabsTrigger value="onboarding">{t('Onboarding', 'Onboarding')}</TabsTrigger>
            <TabsTrigger value="fees">{t('Fee Management', 'Kelola Biaya')}</TabsTrigger>
            {roles.includes('super_admin') && <TabsTrigger value="payouts">{t('Payouts', 'Payout')}</TabsTrigger>}
            <TabsTrigger value="moderation">{t('Moderation', 'Moderasi')}</TabsTrigger>
            <TabsTrigger value="catalog">{t('Catalog', 'Katalog')}</TabsTrigger>
            <TabsTrigger value="roles">{t('Roles', 'Peran')}</TabsTrigger>
            <TabsTrigger value="audit">{t('Audit Log', 'Catatan Audit')}</TabsTrigger>
            {roles.includes('super_admin') && <TabsTrigger value="limits">{t('Service Limits', 'Batas Layanan')}</TabsTrigger>}
          </TabsList>

          {/* Approvals */}
          <TabsContent value="approvals" className="space-y-6">
            <AdminWaSharing enabled={authChecked} />

            <div className="flex items-center gap-3">
              <h3 className="font-display text-base font-semibold">{t('Approvals', 'Approval')}</h3>
              <span className="text-sm text-muted-foreground">{approvalWaiting} {t('waiting for a decision', 'menunggu keputusan')}</span>
              <Button
                size="sm"
                variant="outline"
                className="ml-auto"
                onClick={() => setOpenApprovals(allApprovalsOpen ? {} : Object.fromEntries(APPROVAL_KEYS.map((k) => [k, true])))}
              >
                {allApprovalsOpen ? t('Collapse all', 'Tutup semua') : t('Open all', 'Buka semua')}
              </Button>
            </div>

            {/* Events awaiting approval */}
            <AdminApprovalSection
              title={t('Event Approvals', 'Approval Event')}
              icon={<Calendar />}
              count={pendingEvents.length}
              open={!!openApprovals.events}
              onOpenChange={(value) => setOpenApprovals((prev) => ({ ...prev, events: value }))}
            >
                {pendingEvents.length === 0 ? (
                  <p className="text-sm text-muted-foreground">{t('No events waiting for approval.', 'Tidak ada event yang menunggu persetujuan.')}</p>
                ) : (
                  <div className="space-y-3">
                    {pagedEvents.items.map((e) => (
                      <div key={e.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border/60 p-3">
                        <div className="min-w-0">
                          <p className="truncate font-medium">{e.title}</p>
                          <p className="text-xs text-muted-foreground">
                            <span className="capitalize">{e.event_type}</span> · {e.location}
                            {e.regions?.name ? ` · ${e.regions.name}` : ''} · {new Date(e.event_date).toLocaleDateString('id-ID')}
                          </p>
                        </div>
                        <div className="flex gap-2">
                          <Button size="sm" onClick={() => modifyEventApproval(e.id, 'approved')} className="gap-1"><Check className="h-3.5 w-3.5" /> {t('Approve', 'Setujui')}</Button>
                          <Button size="sm" variant="outline" onClick={() => modifyEventApproval(e.id, 'rejected')} className="gap-1"><X className="h-3.5 w-3.5" /> {t('Reject', 'Tolak')}</Button>
                        </div>
                      </div>
                    ))}
                    <Pager className="mt-4" {...pagedEvents.pager} />
                  </div>
                )}
            </AdminApprovalSection>

            {/* Companies */}
            <AdminApprovalSection
              title={t('Company Approvals', 'Approval Perusahaan')}
              icon={<Building2 />}
              count={visibleCompanies.length}
              open={!!openApprovals.companies}
              onOpenChange={(value) => setOpenApprovals((prev) => ({ ...prev, companies: value }))}
            >
                {visibleCompanies.length === 0 ? (
                  <p className="text-sm text-muted-foreground">{t('Nothing waiting for a decision.', 'Tidak ada yang menunggu keputusan.')}</p>
                ) : (
                  <div className="space-y-3">
                    {pagedCompanies.items.map((c) => (
                      <div key={c.id} className="flex items-center justify-between rounded-lg border border-border/60 p-4">
                        <div>
                          <p className="font-medium">{c.name}</p>
                          <p className="text-sm text-muted-foreground">{c.industry} • {c.location} • by {c.profiles?.full_name ?? 'Unknown'}</p>
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge variant={c.approval_status === 'approved' ? 'default' : c.approval_status === 'rejected' ? 'destructive' : 'secondary'} className="capitalize">{c.approval_status}</Badge>
                          {c.approval_status === 'pending' && (
                            <>
                              <Button size="sm" onClick={() => modifyCompanyApproval(c.id, 'approved')} className="gap-1"><Check className="h-3.5 w-3.5" /> {t('Approve', 'Setujui')}</Button>
                              <Button size="sm" variant="outline" onClick={() => modifyCompanyApproval(c.id, 'rejected')} className="gap-1"><X className="h-3.5 w-3.5" /> {t('Reject', 'Tolak')}</Button>
                            </>
                          )}
                        </div>
                      </div>
                    ))}
                    <Pager className="mt-4" {...pagedCompanies.pager} />
                  </div>
                )}
            </AdminApprovalSection>

            {/* Agencies — REST.md Bagian 7: "pola sama seperti approval company" */}
            <AdminApprovalSection
              title={t('Agency Approvals', 'Approval Agency')}
              icon={<FolderKanban />}
              count={pendingAgencies.length}
              open={!!openApprovals.agencies}
              onOpenChange={(value) => setOpenApprovals((prev) => ({ ...prev, agencies: value }))}
            >
                {pendingAgencies.length === 0 ? (
                  <p className="text-sm text-muted-foreground">{t('Nothing waiting for a decision.', 'Tidak ada yang menunggu keputusan.')}</p>
                ) : (
                  <div className="space-y-3">
                    {pagedAgencies.items.map((a) => (
                      <div key={a.id} className="flex items-center justify-between rounded-lg border border-border/60 p-4">
                        <div>
                          <p className="font-medium">{a.name}</p>
                          <p className="text-sm text-muted-foreground">{t('by', 'oleh')} {a.profiles?.full_name ?? 'Unknown'}</p>
                        </div>
                        <div className="flex items-center gap-2">
                          <Button size="sm" onClick={() => modifyAgencyApproval(a.id, 'approved')} className="gap-1"><Check className="h-3.5 w-3.5" /> {t('Approve', 'Setujui')}</Button>
                          <Button size="sm" variant="outline" onClick={() => modifyAgencyApproval(a.id, 'rejected')} className="gap-1"><X className="h-3.5 w-3.5" /> {t('Reject', 'Tolak')}</Button>
                        </div>
                      </div>
                    ))}
                    <Pager className="mt-4" {...pagedAgencies.pager} />
                  </div>
                )}
            </AdminApprovalSection>

            {/* Team Collabs matching — REST.md Bagian 6.2: human-in-the-loop,
                naming who a team was matched with hands both sides to WhatsApp. */}
            <AdminApprovalSection
              title={t('Team Collabs Matching', 'Pencocokan Team Collabs')}
              icon={<Users />}
              count={openTeamCollabs.length}
              open={!!openApprovals.teamCollabs}
              onOpenChange={(value) => setOpenApprovals((prev) => ({ ...prev, teamCollabs: value }))}
            >
                {openTeamCollabs.length === 0 ? (
                  <p className="text-sm text-muted-foreground">{t('No open listings.', 'Tidak ada listing terbuka.')}</p>
                ) : (
                  <div className="space-y-3">
                    {pagedTeamCollabs.items.map((c) => (
                      <div key={c.id} className="rounded-lg border border-border/60 p-4">
                        <p className="font-medium">{c.focus}</p>
                        <p className="text-sm text-muted-foreground">{c.teams?.name ?? t('A team', 'Sebuah tim')} · {c.profiles?.full_name ?? 'Unknown'}</p>
                        <div className="mt-3 flex flex-wrap items-center gap-2">
                          <Input
                            value={matchDrafts[c.id] ?? ''}
                            onChange={(e) => setMatchDrafts((d) => ({ ...d, [c.id]: e.target.value }))}
                            placeholder={t('Matched with (client / team name)', 'Dipasangkan dengan (nama klien / tim)')}
                            className="max-w-xs"
                          />
                          <Button size="sm" onClick={() => modifyTeamCollabsMatch(c.id)} disabled={changeAdminTeamCollabsMatch.isPending} className="gap-1">
                            <Check className="h-3.5 w-3.5" /> {t('Mark Matched', 'Tandai Matched')}
                          </Button>
                          <Button size="sm" variant="outline" onClick={() => modifyTeamCollabsClose(c.id)} disabled={changeAdminTeamCollabsClose.isPending} className="gap-1">
                            <Ban className="h-3.5 w-3.5" /> {t('Close listing', 'Tutup listing')}
                          </Button>
                        </div>
                      </div>
                    ))}
                    <Pager className="mt-4" {...pagedTeamCollabs.pager} />
                  </div>
                )}
            </AdminApprovalSection>

            {/* Coaches & Talents */}
            <AdminApprovalSection
              title={t('Coach & Talent Approvals', 'Approval Coach & Talent')}
              icon={<GraduationCap />}
              count={visiblePeople.length}
              open={!!openApprovals.people}
              onOpenChange={(value) => setOpenApprovals((prev) => ({ ...prev, people: value }))}
            >
                {visiblePeople.length === 0 ? (
                  <p className="text-sm text-muted-foreground">{t('No applications yet.', 'Belum ada pendaftaran.')}</p>
                ) : (
                  <div className="space-y-3">
                    {pagedPeople.items.map((c) => (
                      <div key={c.id} className="rounded-lg border border-border/60 p-4">
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="font-medium">{c.full_name ?? 'Anonymous'}</p>
                            <p className="text-sm text-muted-foreground">{c.bio?.slice(0, 80) ?? 'No bio'}</p>
                          </div>
                        </div>
                        <div className="mt-3 flex flex-wrap items-center gap-2">
                          {c.is_coach && (
                            <>
                              <Badge variant="secondary" className="gap-1"><GraduationCap className="h-3 w-3" /> Coach: {c.coach_approved}</Badge>
                              {c.coach_approved === 'pending' && (
                                <>
                                  <Button size="sm" onClick={() => modifyUserApproval(c.id, 'coach_approved', 'approved')} className="gap-1"><Check className="h-3.5 w-3.5" /> {t('Approve Coach', 'Setujui Coach')}</Button>
                                  <Button size="sm" variant="outline" onClick={() => modifyUserApproval(c.id, 'coach_approved', 'rejected')} className="gap-1"><X className="h-3.5 w-3.5" /> {t('Reject', 'Tolak')}</Button>
                                </>
                              )}
                            </>
                          )}
                          {c.is_talent && (
                            <>
                              <Badge variant="secondary" className="gap-1"><Star className="h-3 w-3" /> Talent: {c.talent_approved}</Badge>
                              {c.talent_approved === 'pending' && (
                                <>
                                  <Button size="sm" onClick={() => modifyUserApproval(c.id, 'talent_approved', 'approved')} className="gap-1"><Check className="h-3.5 w-3.5" /> {t('Approve Talent', 'Setujui Talent')}</Button>
                                  <Button size="sm" variant="outline" onClick={() => modifyUserApproval(c.id, 'talent_approved', 'rejected')} className="gap-1"><X className="h-3.5 w-3.5" /> {t('Reject', 'Tolak')}</Button>
                                </>
                              )}
                            </>
                          )}
                        </div>
                      </div>
                    ))}
                    <Pager className="mt-4" {...pagedPeople.pager} />
                  </div>
                )}
            </AdminApprovalSection>
          </TabsContent>

          {/* Payments */}
          <TabsContent value="payments" className="space-y-6">
            <Card className="glass">
              <CardHeader><CardTitle className="flex items-center gap-2"><CreditCard className="h-5 w-5" /> {t('Payment Verification', 'Verifikasi Pembayaran')}</CardTitle></CardHeader>
              <CardContent>
                <p className="mb-4 text-sm text-muted-foreground">{t('Verify payments submitted by users across bookings, courses, events, and agency projects.', 'Verifikasi pembayaran yang dikirim pengguna untuk booking, kursus, event, dan proyek agency.')}</p>
                {payments.length === 0 ? (
                  <div className="py-8 text-center">
                    <CreditCard className="mx-auto mb-3 h-10 w-10 text-muted-foreground/40" />
                    <p className="text-sm text-muted-foreground">{t('No pending payments.', 'Tidak ada pembayaran tertunda.')}</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {pagedPayments.items.map((row, i) => (
                      <div key={`${row.table}-${row.id}-${row.subField ?? ''}-${i}`} className="rounded-lg border border-border/60 p-4">
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                          <div className="flex-1">
                            <div className="flex items-center gap-2">
                              <Badge variant="outline" className="text-xs">{row.category}</Badge>
                              <span className="font-medium">{row.item}</span>
                              <Badge variant={row.status === 'awaiting_confirmation' ? 'secondary' : 'outline'} className="text-xs">
                                {row.status === 'awaiting_confirmation' ? t('Awaiting', 'Menunggu') : t('Unpaid', 'Belum Bayar')}
                              </Badge>
                            </div>
                            <p className="mt-1 text-sm text-muted-foreground">
                              {t('Amount', 'Jumlah')}: <span className="font-medium text-foreground">{new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(row.amount)}</span>
                            </p>
                            {row.checkoutAmount != null && (
                              <p className="mt-1 text-sm">
                                {t('QRIS transfer to match', 'Transfer QRIS untuk dicocokkan')}:{' '}
                                <span className="rounded bg-primary/10 px-1 font-semibold tabular-nums text-primary">
                                  {new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(row.checkoutAmount)}
                                </span>
                                {row.checkoutStatus === 'pending' && <span className="ml-1 text-xs text-muted-foreground">({t('not reported yet', 'belum dilaporkan')})</span>}
                              </p>
                            )}
                            <p className="mt-1 text-xs text-muted-foreground">
                              {t('Waiting', 'Menunggu')}: {getWaitingLabel(row.reportedAt ?? row.created_at, new Date(), 'id')}
                            </p>
                            {row.note && <p className="mt-1 text-xs text-muted-foreground">{t('Note', 'Catatan')}: {row.note}</p>}
                          </div>
                          <div className="flex flex-wrap items-center gap-2">
                            {!isSuperAdmin && (
                              <span className="text-xs text-muted-foreground">{t('Waiting for super admin verification', 'Menunggu verifikasi super admin')}</span>
                            )}
                            {isSuperAdmin && row.checkoutStatus === 'reported' && (
                              <Button size="sm" variant="ghost" onClick={() => submitPaymentTelegram(row)} disabled={storeAdminPaymentTelegram.isPending}>
                                {t('Resend Telegram', 'Kirim ulang Telegram')}
                              </Button>
                            )}
                            {isSuperAdmin && (
                              <>
                                <AdminPayConfirmButton table={row.table} id={row.id} subField={row.subField} onConfirm={() => modifyPaymentPaid(row)} />
                                <Button size="sm" variant="outline" onClick={() => modifyPaymentReset(row)} className="gap-1"><RotateCcw className="h-3.5 w-3.5" /> {t('Reset', 'Reset')}</Button>
                              </>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                    <Pager className="mt-4" {...pagedPayments.pager} />
                  </div>
                )}
              </CardContent>
            </Card>
            {isSuperAdmin && <AdminPaymentCases enabled={authChecked} />}
          </TabsContent>

          {/* Agency Projects */}
          <TabsContent value="agency" className="space-y-6">
            <Card className="glass">
              <CardHeader><CardTitle className="flex items-center gap-2"><FolderKanban className="h-5 w-5" /> {t('Agency Project Pipeline', 'Pipeline Proyek Agency')}</CardTitle></CardHeader>
              <CardContent>
                {agencyProjects.length === 0 ? (
                  <p className="text-sm text-muted-foreground">{t('No agency projects yet.', 'Belum ada proyek agency.')}</p>
                ) : (
                  <div className="space-y-3">
                    {pagedAgencyProjects.items.map((p) => (
                      <div key={p.id} className="rounded-lg border border-border/60 p-4">
                        <div className="flex items-start justify-between">
                          <div>
                            <p className="font-medium">{p.client_name} {p.client_company && `· ${p.client_company}`}</p>
                            <p className="text-sm text-muted-foreground">{p.agency_services?.category ?? 'N/A'} — {p.agency_services?.title ?? 'N/A'}</p>
                            <p className="mt-1 text-xs text-muted-foreground">{p.scope?.slice(0, 100) ?? 'No scope'}</p>
                            {p.budget && <p className="mt-1 text-xs text-muted-foreground">{t('Budget', 'Budget')}: Rp {(p.budget / 1000000).toFixed(1)}M</p>}
                          </div>
                          <Badge variant={p.status === 'completed' ? 'default' : p.status === 'cancelled' ? 'destructive' : p.status === 'in_review' ? 'secondary' : 'outline'} className="capitalize">{p.status?.replace('_', ' ')}</Badge>
                        </div>
                        <div className="mt-3 flex flex-wrap gap-2">
                          <Select defaultValue={p.status} onValueChange={(v) => modifyAgencyStatus(p.id, v)}>
                            <SelectTrigger className="h-8 w-40 text-xs"><SelectValue /></SelectTrigger>
                            {/* Exactly the agency_projects.status CHECK (migration 006). */}
                            <SelectContent>
                              {AGENCY_PROJECT_STATUSES.map((status) => (
                                <SelectItem key={status.value} value={status.value}>{t(status.en, status.id)}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                    ))}
                    <Pager className="mt-4" {...pagedAgencyProjects.pager} />
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Analytics */}
          <TabsContent value="analytics" className="space-y-6">
            <AnalyticsCharts data={analyticsData} t={t} />
          </TabsContent>

          {roles.includes('super_admin') && (
            <TabsContent value="payouts">
              <AdminPayouts enabled={authChecked} />
            </TabsContent>
          )}

          {/* Fee Management */}
          <TabsContent value="fees">
            <Card className="glass">
              <CardHeader><CardTitle className="flex items-center gap-2"><Settings className="h-5 w-5" /> {t('Fee & Revenue Share Configuration', 'Konfigurasi Biaya & Revenue Share')}</CardTitle></CardHeader>
              <CardContent className="space-y-6">
                {settings && (
                  <>
                    <div className="grid gap-4 sm:grid-cols-3">
                      <div className="space-y-2">
                        <Label htmlFor="taf">{t('Talent Admin Fee (%)', 'Biaya Admin Talent (%)')}</Label>
                        <Input id="taf" type="number" step="0.01" value={settings.talent_admin_fee_percentage} onChange={(e) => setSettings({ ...settings, talent_admin_fee_percentage: e.target.value })} />
                        <p className="text-xs text-muted-foreground">{t('Deducted from each talent booking', 'Dipotong dari setiap booking talent')}</p>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="aaf">{t('Agency Admin Fee (%)', 'Biaya Admin Agency (%)')}</Label>
                        <Input id="aaf" type="number" step="0.01" value={settings.agency_admin_fee_percentage} onChange={(e) => setSettings({ ...settings, agency_admin_fee_percentage: e.target.value })} />
                        <p className="text-xs text-muted-foreground">{t('Charged on DP payment', 'Dikenakan pada pembayaran DP')}</p>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="ars">{t('Agency Revenue Share (%)', 'Revenue Share Agency (%)')}</Label>
                        <Input id="ars" type="number" step="0.01" value={settings.agency_revenue_share_percentage} onChange={(e) => setSettings({ ...settings, agency_revenue_share_percentage: e.target.value })} />
                        <p className="text-xs text-muted-foreground">{t('Applied on final payment', 'Diterapkan pada pembayaran akhir')}</p>
                      </div>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-3">
                      <div className="space-y-2">
                        <Label htmlFor="caf">{t('Course Admin Fee (%)', 'Biaya Admin Kursus (%)')}</Label>
                        <Input id="caf" type="number" step="0.01" min="0" max="100" value={settings.course_admin_fee_percentage ?? ''} onChange={(e) => setSettings({ ...settings, course_admin_fee_percentage: e.target.value })} />
                        <p className="text-xs text-muted-foreground">{t('Deducted from each paid course', 'Dipotong dari setiap kursus berbayar')}</p>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="eaf">{t('Event Admin Fee (%)', 'Biaya Admin Event (%)')}</Label>
                        <Input id="eaf" type="number" step="0.01" min="0" max="100" value={settings.event_admin_fee_percentage ?? ''} onChange={(e) => setSettings({ ...settings, event_admin_fee_percentage: e.target.value })} />
                        <p className="text-xs text-muted-foreground">{t('Deducted from each paid event ticket', 'Dipotong dari setiap tiket event berbayar')}</p>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="gaf">{t('Gathering Admin Fee (%)', 'Biaya Admin Gathering (%)')}</Label>
                        <Input id="gaf" type="number" step="0.01" min="0" max="100" value={settings.gathering_admin_fee_percentage ?? ''} onChange={(e) => setSettings({ ...settings, gathering_admin_fee_percentage: e.target.value })} />
                        <p className="text-xs text-muted-foreground">{t('Deducted from each gathering ticket', 'Dipotong dari setiap tiket gathering')}</p>
                      </div>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {t('Fees are saved on each payment when it is created; changing them never alters past payments.', 'Fee disimpan di setiap pembayaran saat dibuat; mengubahnya tidak mengubah pembayaran lama.')}
                    </p>

                    <div className="space-y-3">
                      <h4 className="text-sm font-semibold">{t('QRIS (GoPay merchant)', 'QRIS (GoPay merchant)')}</h4>
                      <p className="text-xs text-muted-foreground">
                        {t(
                          'Paste the text your static QRIS decodes to (scan it with any QR reader). Once set, every payment uses QRIS with the amount filled in, and the GoAkal links below are hidden. Leave empty to keep GoAkal.',
                          'Tempel teks hasil scan QRIS statis (pakai aplikasi pembaca QR apa saja). Setelah diisi, semua pembayaran memakai QRIS dengan nominal otomatis dan link GoAkal di bawah disembunyikan. Kosongkan untuk tetap memakai GoAkal.'
                        )}
                      </p>
                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <Label htmlFor="qris">{t('Static QRIS text', 'Teks QRIS statis')}</Label>
                          <Button type="button" variant="ghost" size="sm" className="h-7 gap-1 px-2 text-xs" onClick={() => setShowQris((v) => !v)} aria-pressed={showQris}>
                            {showQris ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                            {showQris ? t('Hide', 'Sembunyikan') : t('Show', 'Tampilkan')}
                          </Button>
                        </div>
                        <textarea
                          id="qris"
                          rows={3}
                          spellCheck={false}
                          autoComplete="off"
                          className={`w-full rounded-md border border-input bg-background px-3 py-2 font-mono text-xs transition-[filter] ${showQris ? '' : 'blur-sm select-none'}`}
                          value={settings.qris_payload ?? ''}
                          onChange={(e) => setSettings({ ...settings, qris_payload: e.target.value })}
                          placeholder="00020101021126..."
                        />
                        {settings.qris_payload?.trim() && (
                          <p className={`text-xs ${getQrisValidationError(settings.qris_payload) ? 'text-destructive' : 'text-success'}`}>
                            {getQrisValidationError(settings.qris_payload) ?? (
                              <>
                                {t('Valid QRIS', 'QRIS valid')} · <span className={showQris ? '' : 'blur-sm select-none'}>{getQrisMerchantName(settings.qris_payload) ?? ''}</span>
                              </>
                            )}
                          </p>
                        )}
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="qmn">{t('Name shown under the QR', 'Nama di bawah QR')}</Label>
                        <Input id="qmn" value={settings.qris_merchant_name ?? ''} onChange={(e) => setSettings({ ...settings, qris_merchant_name: e.target.value })} placeholder="GoPay · MasmasIT" />
                      </div>
                    </div>

                    <div className="space-y-3">
                      <h4 className="text-sm font-semibold">{t('GoAkal Payment Links', 'Link Pembayaran GoAkal')}</h4>
                      <p className="text-xs text-muted-foreground">{t('Default fallback payment links for each category. Admin can override per record.', 'Link pembayaran default per kategori. Admin dapat override per record.')}</p>
                      <div className="grid gap-4 sm:grid-cols-2">
                        <div className="space-y-2">
                          <Label htmlFor="lb">{t('Bookings GoAkal URL', 'URL GoAkal Booking')}</Label>
                          <Input id="lb" value={settings.goakal_bookings_url ?? ''} onChange={(e) => setSettings({ ...settings, goakal_bookings_url: e.target.value })} placeholder="https://checkout.example/your-booking-product" />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="la">{t('Agency GoAkal URL', 'URL GoAkal Agency')}</Label>
                          <Input id="la" value={settings.goakal_agency_url ?? ''} onChange={(e) => setSettings({ ...settings, goakal_agency_url: e.target.value })} placeholder="https://checkout.example/your-agency-product" />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="lc">{t('Courses GoAkal URL', 'URL GoAkal Kursus')}</Label>
                          <Input id="lc" value={settings.goakal_courses_url ?? ''} onChange={(e) => setSettings({ ...settings, goakal_courses_url: e.target.value })} placeholder="https://checkout.example/your-course-product" />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="le">{t('Events GoAkal URL', 'URL GoAkal Event')}</Label>
                          <Input id="le" value={settings.goakal_events_url ?? ''} onChange={(e) => setSettings({ ...settings, goakal_events_url: e.target.value })} placeholder="https://checkout.example/your-event-product" />
                        </div>
                      </div>
                    </div>

                    <div className="space-y-3">
                      <h4 className="text-sm font-semibold">{t('Module Fee Activation', 'Aktivasi Biaya Modul')}</h4>
                      <p className="text-xs text-muted-foreground">{t('Toggle fees for community modules. Currently inactive (free) for MVP.', 'Aktifkan biaya untuk modul komunitas. Saat ini nonaktif (gratis) untuk MVP.')}</p>
                      {[
                        { key: 'job_fee_active', label: t('Job Portal Fees', 'Biaya Job Portal') },
                        { key: 'project_fee_active', label: t('Project Portal Fees', 'Biaya Project Portal') },
                        { key: 'lms_fee_active', label: t('LMS Fees', 'Biaya LMS') },
                        { key: 'event_fee_active', label: t('Event Fees', 'Biaya Event') },
                      ].map((item) => (
                        <div key={item.key} className="flex items-center justify-between rounded-lg border border-border/60 p-3">
                          <span className="text-sm">{item.label}</span>
                          <Button
                            size="sm"
                            variant={settings[item.key] ? 'default' : 'outline'}
                            onClick={() => setSettings({ ...settings, [item.key]: !settings[item.key] })}
                          >
                            {settings[item.key] ? t('Active', 'Aktif') : t('Inactive', 'Nonaktif')}
                          </Button>
                        </div>
                      ))}
                    </div>

                    <Button onClick={saveSettings} disabled={savingSettings} className="gap-2">
                      {savingSettings ? <Loader2 className="h-4 w-4 animate-spin" /> : <Settings className="h-4 w-4" />} {t('Save Settings', 'Simpan Pengaturan')}
                    </Button>
                  </>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="applications">
            <AdminApplications enabled={authChecked} />
          </TabsContent>

          <TabsContent value="members">
            <AdminMembers enabled={authChecked} currentUserId={user?.id} />
          </TabsContent>

          {/* Moderation */}
          <TabsContent value="moderation">
            <AdminModeration enabled={authChecked} />
          </TabsContent>

          <TabsContent value="catalog" className="space-y-6">
            <AdminAgencies enabled={authChecked} />
            <AdminCatalog enabled={authChecked} />
          </TabsContent>

          <TabsContent value="roles">
            <AdminRoles isSuperAdmin={isSuperAdmin} currentUserId={user?.id} />
          </TabsContent>

          <TabsContent value="users">
            <AdminUserActivity enabled={authChecked} />
          </TabsContent>

          <TabsContent value="onboarding">
            <AdminOnboarding enabled={authChecked} />
          </TabsContent>

          {roles.includes('super_admin') && (
            <TabsContent value="limits">
              <AdminPlatformLimits enabled={authChecked} />
            </TabsContent>
          )}

          <TabsContent value="audit">
            <AdminAuditLog enabled={authChecked} />
          </TabsContent>
        </Tabs>
      </div>
    </AppShell>
  );
}
