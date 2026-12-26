'use client';

import { usePathname } from 'next/navigation';

import { useAuth } from '@/components/auth-provider';
import { MemberShell } from '@/components/member-shell';
import { Navbar } from '@/components/navbar';
import { useShellHint } from '@/components/shell-hint';
import { Footer } from '@/components/footer';
import { cn } from '@/shared/lib/utils';

const PUBLIC_PATHS = ['/', '/about', '/contact', '/login', '/register', '/forgot-password', '/reset-password', '/privacy-policy', '/terms-of-service'];
const isPublicPath = (pathname: string) => PUBLIC_PATHS.some((p) => pathname === p || pathname.startsWith(`${p}/`));

/**
 * Signed-in pages get the member top bar (tabs, search, Explore and Me menus,
 * bottom tabs on a phone). There is no sidebar. Public pages and guests keep the
 * marketing top bar and the footer.
 */
export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { user, loading } = useAuth();
  const { signedIn } = useShellHint();
  const isHome = pathname === '/';

  // While auth loads, trust the server's session-cookie hint so a refresh does
  // not flash the public bar; a session that turns out invalid falls back.
  const member = loading ? signedIn : Boolean(user);
  if (member && !isPublicPath(pathname)) return <MemberShell>{children}</MemberShell>;

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <Navbar />
      <main className={cn('flex-1', !isHome && 'pt-16')}>{children}</main>
      <Footer />
    </div>
  );
}
