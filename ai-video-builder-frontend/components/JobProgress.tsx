'use client';

import type { Job } from '@/lib/types';

interface JobProgressProps {
  job: Job;
}

const stageLabel: Record<string, string> = {
  generate_scenes: 'Planning scenes',
  image_generation: 'Generating images',
  image_to_video: 'Animating scenes',
  tts: 'Generating voiceover',
  captions: 'Building captions',
  render_manifest: 'Preparing render',
  rendering: 'Rendering final video',
  upload: 'Uploading assets',
};

const stages = [
  'generate_scenes',
  'image_generation',
  'image_to_video',
  'tts',
  'captions',
  'render_manifest',
  'rendering',
];

export function JobProgress({ job }: JobProgressProps) {
  const currentIdx = stages.indexOf(job.stage);

  return (
    <div className="rounded-xl border border-white/8 bg-white/3 p-5">
      <div className="flex items-start justify-between mb-4">
        <div>
          <h3 className="text-sm font-semibold text-white">Generation Progress</h3>
          <p className="text-xs text-zinc-500 mt-0.5">
            {stageLabel[job.stage] ?? job.stage}
          </p>
        </div>
        <span className="text-2xl font-bold text-violet-400 tabular-nums">
          {job.progress}%
        </span>
      </div>

      <div className="relative h-2 w-full overflow-hidden rounded-full bg-white/5 mb-5">
        <div
          className="h-full rounded-full bg-gradient-to-r from-violet-600 to-purple-400 transition-all duration-500"
          style={{ width: `${job.progress}%` }}
        />
      </div>

      <div className="space-y-2">
        {stages.map((stage, idx) => {
          const isCompleted = idx < currentIdx;
          const isCurrent = idx === currentIdx;
          const isPending = idx > currentIdx;

          return (
            <div key={stage} className="flex items-center gap-3">
              <div
                className={[
                  'flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-xs',
                  isCompleted
                    ? 'bg-emerald-500/20 text-emerald-400'
                    : isCurrent
                    ? 'bg-violet-500/20 text-violet-400'
                    : 'bg-white/5 text-zinc-600',
                ].join(' ')}
              >
                {isCompleted ? (
                  <svg viewBox="0 0 24 24" className="h-3 w-3" fill="none">
                    <path
                      d="M20 6L9 17l-5-5"
                      stroke="currentColor"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                ) : isCurrent ? (
                  <span className="h-1.5 w-1.5 rounded-full bg-current animate-pulse" />
                ) : (
                  <span className="h-1.5 w-1.5 rounded-full bg-current" />
                )}
              </div>
              <span
                className={[
                  'text-xs',
                  isCompleted
                    ? 'text-zinc-400 line-through'
                    : isCurrent
                    ? 'text-white font-medium'
                    : 'text-zinc-600',
                ].join(' ')}
              >
                {stageLabel[stage] ?? stage}
              </span>
            </div>
          );
        })}
      </div>

      {job.error && (
        <div className="mt-4 rounded-lg border border-red-500/20 bg-red-500/10 p-3">
          <p className="text-xs font-medium text-red-400">{job.error.code}</p>
          <p className="text-xs text-red-300/70 mt-0.5">{job.error.message}</p>
          {job.error.retryable && (
            <p className="text-xs text-zinc-500 mt-1">This error is retryable.</p>
          )}
        </div>
      )}
    </div>
  );
}
