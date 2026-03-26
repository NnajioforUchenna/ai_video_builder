'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/lib/store';
import { signOut } from '@/lib/auth';
import { Button } from './ui/Button';

export function Navbar() {
  const { user } = useAuthStore();
  const router = useRouter();

  async function handleSignOut() {
    await signOut();
    router.push('/login');
  }

  return (
    <header className="sticky top-0 z-50 border-b border-white/5 bg-[#09090f]/80 backdrop-blur-sm">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between">
          <Link href="/dashboard" className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-violet-600">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                className="h-4 w-4 text-white"
              >
                <path
                  d="M15 10l4.553-2.277A2 2 0 0122 9.5v5a2 2 0 01-2.447 1.949L15 14M2 8.5A2.5 2.5 0 014.5 6h8A2.5 2.5 0 0115 8.5v7A2.5 2.5 0 0112.5 18h-8A2.5 2.5 0 012 15.5v-7z"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
            <span className="text-sm font-semibold text-white">AdGen AI</span>
          </Link>

          <nav className="hidden md:flex items-center gap-6">
            <Link
              href="/dashboard"
              className="text-sm text-zinc-400 hover:text-white transition-colors"
            >
              Projects
            </Link>
          </nav>

          <div className="flex items-center gap-3">
            {user && (
              <span className="hidden sm:block text-xs text-zinc-500">
                {user.email}
              </span>
            )}
            <Button variant="ghost" size="sm" onClick={handleSignOut}>
              Sign out
            </Button>
          </div>
        </div>
      </div>
    </header>
  );
}
