'use client';

import { useEffect, useState, use } from 'react';
import Link from 'next/link';
import {
  subscribeToProject,
  subscribeToJob,
  subscribeToScenes,
} from '@/lib/firestore';
import type { Project, Job, Scene } from '@/lib/types';
import { StatusBadge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Spinner } from '@/components/ui/Spinner';
import { SceneCard } from '@/components/SceneCard';
import { JobProgress } from '@/components/JobProgress';
import { VideoPlayer } from '@/components/VideoPlayer';

interface PageProps {
  params: Promise<{ projectId: string }>;
}

export default function ProjectPage({ params }: PageProps) {
  const { projectId } = use(params);

  const [project, setProject] = useState<Project | null>(null);
  const [job, setJob] = useState<Job | null>(null);
  const [scenes, setScenes] = useState<Scene[]>([]);
  const [loadingProject, setLoadingProject] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  useEffect(() => {
    const unsubProject = subscribeToProject(projectId, (p) => {
      setProject(p);
      setLoadingProject(false);
    });
    const unsubScenes = subscribeToScenes(projectId, setScenes);
    return () => {
      unsubProject();
      unsubScenes();
    };
  }, [projectId]);

  useEffect(() => {
    if (!project?.currentJobId) {
      setJob(null);
      return;
    }
    const unsub = subscribeToJob(project.currentJobId, setJob);
    return unsub;
  }, [project?.currentJobId]);

  async function handleStartGeneration() {
    setActionLoading(true);
    setActionError(null);
    try {
      const res = await fetch(`/api/projects/${projectId}/start`, { method: 'POST' });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        setActionError(body.error ?? 'Failed to start generation');
      }
    } finally {
      setActionLoading(false);
    }
  }

  async function handleRender() {
    setActionLoading(true);
    setActionError(null);
    try {
      const res = await fetch(`/api/projects/${projectId}/render`, { method: 'POST' });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        setActionError(body.error ?? 'Failed to trigger render');
      }
    } finally {
      setActionLoading(false);
    }
  }

  async function handleDownload() {
    const res = await fetch(`/api/projects/${projectId}/download`);
    if (!res.ok) return;
    const { url } = await res.json();
    window.open(url, '_blank');
  }

  async function handleRegenerateImage(sceneId: string) {
    setActionError(null);
    const res = await fetch(`/api/projects/${projectId}/scenes/${sceneId}/regenerate-image`, {
      method: 'POST',
    });
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      setActionError(body.error ?? 'Failed to queue image regeneration');
    }
  }

  async function handleRegenerateVideo(sceneId: string) {
    setActionError(null);
    const res = await fetch(`/api/projects/${projectId}/scenes/${sceneId}/regenerate-video`, {
      method: 'POST',
    });
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      setActionError(body.error ?? 'Failed to queue video regeneration');
    }
  }

  async function handleRegenerateVoiceover(sceneId: string) {
    setActionError(null);
    const res = await fetch(`/api/projects/${projectId}/scenes/${sceneId}/regenerate-voiceover`, {
      method: 'POST',
    });
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      setActionError(body.error ?? 'Failed to queue voiceover regeneration');
    }
  }

  async function handleRegenerateCaptions(sceneId: string) {
    setActionError(null);
    const res = await fetch(`/api/projects/${projectId}/scenes/${sceneId}/regenerate-captions`, {
      method: 'POST',
    });
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      setActionError(body.error ?? 'Failed to queue captions regeneration');
    }
  }

  if (loadingProject) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Spinner size="lg" />
      </div>
    );
  }

  if (!project) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center text-center">
        <p className="text-zinc-400 mb-4">Project not found.</p>
        <Link href="/dashboard">
          <Button variant="secondary">Back to dashboard</Button>
        </Link>
      </div>
    );
  }

  const isActive =
    project.status === 'queued' ||
    project.status === 'processing' ||
    project.status === 'rendering';

  const formatLabel: Record<string, string> = {
    '9:16': 'Vertical 9:16',
    '16:9': 'Landscape 16:9',
    '1:1': 'Square 1:1',
  };

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10">
      {/* Action error banner */}
      {actionError && (
        <div className="mb-6 rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-3 flex items-start gap-3">
          <svg viewBox="0 0 24 24" className="h-5 w-5 text-red-400 flex-shrink-0 mt-0.5" fill="none">
            <path d="M12 9v4m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <div className="flex-1">
            <p className="text-sm text-red-300">{actionError}</p>
          </div>
          <button onClick={() => setActionError(null)} className="text-red-400 hover:text-red-200">
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none">
              <path d="M18 6L6 18M6 6l12 12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
          </button>
        </div>
      )}

      {/* Header */}
      <div className="mb-8">
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-1.5 text-sm text-zinc-500 hover:text-white transition-colors mb-4"
        >
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none">
            <path
              d="M19 12H5M5 12l7 7M5 12l7-7"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          All projects
        </Link>

        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
          <div>
            <div className="flex items-center gap-3 mb-1">
              <h1 className="text-2xl font-bold text-white">{project.title}</h1>
              <StatusBadge status={project.status} />
            </div>
            <div className="flex items-center gap-3 text-xs text-zinc-500">
              <span>{formatLabel[project.format] ?? project.format}</span>
              <span>·</span>
              <span>{project.durationTargetSec}s target</span>
              {scenes.length > 0 && (
                <>
                  <span>·</span>
                  <span>{scenes.length} scenes</span>
                </>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2">
            {project.status === 'draft' && (
              <Button
                onClick={handleStartGeneration}
                loading={actionLoading}
                size="md"
              >
                <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor">
                  <path d="M8 5v14l11-7z" />
                </svg>
                Start generation
              </Button>
            )}
            {/* Re-render: available whenever all scenes have video clips */}
            {scenes.length > 0 &&
              scenes.every((s) => s.videoUrl) &&
              project.status !== 'rendering' && (
              <Button
                variant="secondary"
                onClick={handleRender}
                loading={actionLoading}
                size="md"
              >
                <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none">
                  <path
                    d="M4 4v5h5M20 20v-5h-5M4.07 15A9 9 0 1 0 5.5 5.5L1 10"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                Re-render
              </Button>
            )}
            {project.status === 'completed' && project.finalVideoUrl && (
              <Button onClick={handleDownload} size="md">
                <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none">
                  <path
                    d="M12 3v13m0 0l-4-4m4 4l4-4M3 20h18"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                Download MP4
              </Button>
            )}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
        {/* Left column: script + scenes */}
        <div className="xl:col-span-2 space-y-8">
          {/* Script */}
          <div className="rounded-xl border border-white/8 bg-white/3 p-5">
            <h2 className="text-sm font-semibold text-zinc-300 mb-3">Ad script</h2>
            <p className="text-sm text-zinc-400 leading-relaxed whitespace-pre-wrap">
              {project.script}
            </p>
          </div>

          {/* Scenes */}
          {scenes.length > 0 && (
            <div>
              <h2 className="text-sm font-semibold text-zinc-300 mb-4">
                Scenes ({scenes.length})
              </h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
                {scenes.map((scene) => (
                  <SceneCard
                    key={scene.id}
                    scene={scene}
                    projectId={projectId}
                    onRegenerateImage={handleRegenerateImage}
                    onRegenerateVideo={handleRegenerateVideo}
                    onRegenerateVoiceover={handleRegenerateVoiceover}
                    onRegenerateCaptions={handleRegenerateCaptions}
                  />
                ))}
              </div>
            </div>
          )}

          {/* Empty scenes state while processing */}
          {scenes.length === 0 && isActive && (
            <div className="flex flex-col items-center justify-center rounded-xl border border-white/8 bg-white/3 py-16 text-center">
              <Spinner size="md" className="mb-3" />
              <p className="text-sm text-zinc-500">Scenes will appear here as they generate&hellip;</p>
            </div>
          )}
        </div>

        {/* Right column: status + video */}
        <div className="space-y-5">
          {/* Job progress */}
          {job && (job.status === 'running' || job.status === 'queued') && (
            <JobProgress job={job} />
          )}

          {/* Completed video */}
          {project.status === 'completed' && project.finalVideoUrl ? (
            <VideoPlayer
              url={project.finalVideoUrl}
              thumbnailUrl={project.thumbnailUrl}
              title={project.title}
              onDownload={handleDownload}
            />
          ) : project.status === 'completed' && !project.finalVideoUrl ? (
            <div className="flex flex-col items-center justify-center rounded-xl border border-white/8 bg-white/3 py-16 text-center px-4">
              <svg viewBox="0 0 24 24" className="h-10 w-10 text-violet-400 mb-4" fill="none">
                <path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <h3 className="text-sm font-semibold text-white mb-2">Render Manifest Ready</h3>
              <p className="text-sm text-zinc-400">
                The pipeline successfully generated all scenes, voiceovers, and captions, and built the Remotion manifest. 
                <br /><br />
                To get the final MP4 video, you need to deploy the Cloud Run Remotion renderer and connect it in `renderVideo.ts`.
              </p>
            </div>
          ) : null}

          {/* Project info card */}
          <div className="rounded-xl border border-white/8 bg-white/3 p-5 space-y-3">
            <h3 className="text-sm font-semibold text-zinc-300">Project info</h3>
            <dl className="space-y-2">
              <div className="flex items-center justify-between">
                <dt className="text-xs text-zinc-500">Status</dt>
                <dd>
                  <StatusBadge status={project.status} />
                </dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-xs text-zinc-500">Format</dt>
                <dd className="text-xs text-zinc-300">{formatLabel[project.format]}</dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-xs text-zinc-500">Duration</dt>
                <dd className="text-xs text-zinc-300">{project.durationTargetSec}s</dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-xs text-zinc-500">Scenes</dt>
                <dd className="text-xs text-zinc-300">{scenes.length}</dd>
              </div>
              {project.currentJobId && (
                <div className="flex items-center justify-between">
                  <dt className="text-xs text-zinc-500">Job ID</dt>
                  <dd className="text-xs text-zinc-600 font-mono truncate max-w-[120px]">
                    {project.currentJobId}
                  </dd>
                </div>
              )}
            </dl>
          </div>

          {/* Failed job error */}
          {job?.status === 'failed' && (
            <div className="rounded-xl border border-red-500/20 bg-red-500/10 p-4">
              <h3 className="text-sm font-semibold text-red-400 mb-1">Generation failed</h3>
              {job.error?.message && (
                <p className="text-xs text-red-300/80 mb-3">{job.error.message}</p>
              )}
              <p className="text-xs text-zinc-500 mb-3">
                Use the retry buttons on individual scenes above to resume from the failed stage,
                or restart the full pipeline below.
              </p>
              <Button
                variant="danger"
                size="sm"
                className="w-full"
                onClick={handleStartGeneration}
                loading={actionLoading}
              >
                Restart full pipeline
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
