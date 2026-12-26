import type { Metadata } from 'next';

import DashboardOverview from '@/features/dashboard/components/DashboardOverview';

export const metadata: Metadata = { title: 'Settings — MasmasIT' };

export default function SettingsPage() {
  return <DashboardOverview view="settings" />;
}
