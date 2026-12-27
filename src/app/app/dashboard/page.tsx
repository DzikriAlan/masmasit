import { Suspense } from 'react';

import DashboardOverview from '@/features/dashboard/components/DashboardOverview';

export default function DashboardPage() {
  // useSearchParams (the post filter) needs a Suspense boundary.
  return (
    <Suspense fallback={null}>
      <DashboardOverview />
    </Suspense>
  );
}
