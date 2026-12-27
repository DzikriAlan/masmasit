import {
  Building2,
  FileText,
  FolderKanban,
  Settings,
  Star,
  User,
  Users,
  Wrench,
  Briefcase,
  Activity,
  type LucideIcon,
} from 'lucide-react';

/* The links that used to sit in the left sidebar, minus the ones that are now
   post filters on the home page (jobs, projects, courses, events, builds) and
   minus Messages and Discussions, which are gone. The home page's left and right
   columns and the phone menu draw from this list. */

export type NavItem = {
  href: string;
  labelEn: string;
  labelId: string;
  icon: LucideIcon;
  exact?: boolean;
  adminOnly?: boolean;
  companyOnly?: boolean;
};

export type NavGroup = {
  key: string;
  labelEn: string;
  labelId: string;
  items: NavItem[];
};

export const SECTIONS: NavGroup[] = [
  {
    key: 'explore',
    labelEn: 'Explore',
    labelId: 'Jelajahi',
    items: [
      { href: '/app/directory', labelEn: 'Members', labelId: 'Member', icon: Users },
      { href: '/app/talents', labelEn: 'Talent', labelId: 'Talent', icon: Star },
      { href: '/app/agency', labelEn: 'Agency', labelId: 'Agency', icon: Building2 },
      { href: '/app/services', labelEn: 'Services', labelId: 'Layanan', icon: Wrench },
      { href: '/app/team-builder', labelEn: 'Team Builder', labelId: 'Team Builder', icon: Users },
      { href: '/app/team-collabs', labelEn: 'Team Collabs', labelId: 'Team Collabs', icon: FolderKanban },
      { href: '/app/case-studies', labelEn: 'Case studies', labelId: 'Studi kasus', icon: FileText },
    ],
  },
  {
    key: 'main',
    labelEn: 'Account',
    labelId: 'Akun',
    items: [
      { href: '/app/activity', labelEn: 'My Activity', labelId: 'Aktivitas Saya', icon: Activity },
      { href: '/app/profile', labelEn: 'Profile', labelId: 'Profil', icon: User },
    ],
  },
  {
    key: 'manage',
    labelEn: 'Manage',
    labelId: 'Kelola',
    items: [
      { href: '/app/jobs/applicants', labelEn: 'Job Applicants', labelId: 'Pelamar Lowongan', icon: Briefcase, companyOnly: true },
      { href: '/app/admin', labelEn: 'Admin Panel', labelId: 'Panel Admin', icon: Settings, adminOnly: true },
    ],
  },
];
