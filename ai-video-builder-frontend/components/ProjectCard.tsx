'use client';

import Link from 'next/link';
import type { Project } from '@/lib/types';
import { StatusBadge } from './ui/Badge';

interface ProjectCardProps {
  project: Project;
}

const formatLabel: Record<string, string> = {
  '9:16': 'Vertical 9:16',
  '16:9': 'Landscape 16:9',
  '1:1': 'Square 1:1',
};

export function ProjectCard({ project }: ProjectCardProps) {
  const date = new Date(
    typeof project.createdAt === 'object'
      ? (project.createdAt as { seconds: number }).seconds * 1000
      : project.createdAt
  ).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  return (
    <Link
      href={`/projects/${project.id}`}
      className="group block rounded-xl border border-white/8 bg-white/3 p-5 transition-all hover:border-violet-500/40 hover:bg-white/5"
    >
      <div className="flex items-start justify-between gap-3 mb-3">
        <h3 className="text-sm font-semibold text-white truncate group-hover:text-violet-300 transition-colors">
          {project.title}
        </h3>
        <StatusBadge status={project.status} />
      </div>

      {project.script && (
        <p className="text-xs text-zinc-500 line-clamp-2 mb-4">
          {project.script}
        </p>
      )}

      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1 rounded-md bg-white/5 px-2 py-0.5 text-xs text-zinc-400">
            {formatLabel[project.format] ?? project.format}
          </span>
          <span className="text-xs text-zinc-600">{project.durationTargetSec}s</span>
        </div>
        <span className="text-xs text-zinc-600">{date}</span>
      </div>

      {project.thumbnailUrl && (
        <div className="mt-4 overflow-hidden rounded-lg">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={project.thumbnailUrl}
            alt="Thumbnail"
            className="w-full object-cover aspect-video"
          />
        </div>
      )}
    </Link>
  );
}
