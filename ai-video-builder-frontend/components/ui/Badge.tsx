import type { ProjectStatus, SceneStatus } from '@/lib/types';

type BadgeVariant =
  | 'default'
  | 'draft'
  | 'queued'
  | 'processing'
  | 'rendering'
  | 'completed'
  | 'failed'
  | 'ready'
  | 'generating';

const variantClasses: Record<BadgeVariant, string> = {
  default: 'bg-zinc-800 text-zinc-300',
  draft: 'bg-zinc-800 text-zinc-300',
  queued: 'bg-blue-900/40 text-blue-300 border border-blue-500/30',
  processing: 'bg-amber-900/40 text-amber-300 border border-amber-500/30',
  rendering: 'bg-purple-900/40 text-purple-300 border border-purple-500/30',
  completed: 'bg-emerald-900/40 text-emerald-300 border border-emerald-500/30',
  failed: 'bg-red-900/40 text-red-300 border border-red-500/30',
  ready: 'bg-emerald-900/40 text-emerald-300 border border-emerald-500/30',
  generating: 'bg-amber-900/40 text-amber-300 border border-amber-500/30',
};

function getVariant(status: ProjectStatus | SceneStatus): BadgeVariant {
  if (status === 'draft') return 'draft';
  if (status === 'queued') return 'queued';
  if (status === 'processing') return 'processing';
  if (status === 'rendering') return 'rendering';
  if (status === 'completed' || status === 'ready') return 'completed';
  if (status === 'failed') return 'failed';
  if (
    status === 'image_generating' ||
    status === 'video_generating' ||
    status === 'audio_generating'
  )
    return 'generating';
  return 'default';
}

const statusLabel: Record<string, string> = {
  draft: 'Draft',
  queued: 'Queued',
  processing: 'Processing',
  rendering: 'Rendering',
  completed: 'Completed',
  failed: 'Failed',
  created: 'Created',
  image_generating: 'Generating Image',
  image_generated: 'Image Ready',
  video_generating: 'Generating Video',
  video_generated: 'Video Ready',
  audio_generating: 'Generating Audio',
  audio_generated: 'Audio Ready',
  caption_generated: 'Captions Ready',
  ready: 'Ready',
};

interface BadgeProps {
  status: ProjectStatus | SceneStatus;
  className?: string;
}

export function StatusBadge({ status, className = '' }: BadgeProps) {
  const variant = getVariant(status);
  return (
    <span
      className={[
        'inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium',
        variantClasses[variant],
        className,
      ].join(' ')}
    >
      {(status === 'processing' ||
        status === 'rendering' ||
        status === 'queued' ||
        status.includes('generating')) && (
        <span className="inline-block h-1.5 w-1.5 rounded-full bg-current animate-pulse" />
      )}
      {statusLabel[status] ?? status}
    </span>
  );
}
