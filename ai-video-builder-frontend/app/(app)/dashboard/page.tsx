'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useAuthStore } from '@/lib/store';
import { getUserProjects } from '@/lib/firestore';
import type { Project } from '@/lib/types';
import { ProjectCard } from '@/components/ProjectCard';
import { Button } from '@/components/ui/Button';
import { Spinner } from '@/components/ui/Spinner';

export default function DashboardPage() {
  const { user } = useAuthStore();
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    getUserProjects(user.uid)
      .then(setProjects)
      .finally(() => setLoading(false));
  }, [user]);

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-white">Projects</h1>
          <p className="text-sm text-zinc-500 mt-1">
            Your AI-generated video ad projects
          </p>
        </div>
        <Link href="/projects/new">
          <Button size="md">
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none">
              <path
                d="M12 5v14M5 12h14"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
            </svg>
            New project
          </Button>
        </Link>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-24">
          <Spinner size="lg" />
        </div>
      ) : projects.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-24 text-center">
          <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-violet-600/10 border border-violet-500/20">
            <svg viewBox="0 0 24 24" fill="none" className="h-8 w-8 text-violet-400">
              <path
                d="M15 10l4.553-2.277A2 2 0 0122 9.5v5a2 2 0 01-2.447 1.949L15 14M2 8.5A2.5 2.5 0 014.5 6h8A2.5 2.5 0 0115 8.5v7A2.5 2.5 0 0112.5 18h-8A2.5 2.5 0 012 15.5v-7z"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>
          <h2 className="text-lg font-semibold text-white mb-2">No projects yet</h2>
          <p className="text-sm text-zinc-500 max-w-xs mb-6">
            Create your first AI video ad project. Paste in your marketing copy
            and we&apos;ll handle the rest.
          </p>
          <Link href="/projects/new">
            <Button size="md">Create your first project</Button>
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {projects.map((project) => (
            <ProjectCard key={project.id} project={project} />
          ))}
        </div>
      )}
    </div>
  );
}
