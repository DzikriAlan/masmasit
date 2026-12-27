import type { Metadata } from 'next';
import { Suspense } from 'react';

import DashboardOverview from '@/features/dashboard/components/DashboardOverview';

export const metadata: Metadata = { title: 'Settings — MasmasIT' };

export default function SettingsPage() {
  return <Suspense fallback={null}><DashboardOverview view="settings" /></Suspense>;
}
