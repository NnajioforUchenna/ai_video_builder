'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuthStore } from '@/lib/store';
import type { VideoFormat } from '@/lib/types';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Textarea } from '@/components/ui/Textarea';

const formats: { value: VideoFormat; label: string; desc: string }[] = [
  { value: '9:16', label: '9:16', desc: 'Vertical (Reels, TikTok, Shorts)' },
  { value: '16:9', label: '16:9', desc: 'Landscape (YouTube, Display)' },
  { value: '1:1', label: '1:1', desc: 'Square (Instagram Feed)' },
];

const durations = [15, 30, 45, 60];

export default function NewProjectPage() {
  const router = useRouter();
  const { user } = useAuthStore();

  const [title, setTitle] = useState('');
  const [script, setScript] = useState('');
  const [ctaText, setCtaText] = useState('');
  const [targetAudience, setTargetAudience] = useState('');
  const [visualStyle, setVisualStyle] = useState('');
  const [format, setFormat] = useState<VideoFormat>('9:16');
  const [duration, setDuration] = useState(30);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!user) return;

    setError('');
    setLoading(true);

    try {
      const res = await fetch('/api/projects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title,
          script,
          format,
          durationTargetSec: duration,
          ctaText,
          targetAudience,
          visualStyle,
          userId: user.uid,
        }),
      });

      if (!res.ok) {
        const body = await res.json();
        throw new Error(body.error ?? 'Failed to create project');
      }

      const { projectId } = await res.json();
      router.push(`/projects/${projectId}`);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Something went wrong');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl px-4 sm:px-6 py-10">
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
          Back to projects
        </Link>
        <h1 className="text-2xl font-bold text-white">New project</h1>
        <p className="text-sm text-zinc-500 mt-1">
          Paste your ad copy and configure the output format.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="rounded-xl border border-white/8 bg-white/3 p-5 space-y-4">
          <h2 className="text-sm font-semibold text-zinc-300">Project details</h2>
          <Input
            label="Project title"
            placeholder="e.g. AI Consultation Summer Ad"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
          />
          <Textarea
            label="Ad script / copy"
            placeholder="Paste your ad copy here. Describe your product, offer, and call to action…"
            value={script}
            onChange={(e) => setScript(e.target.value)}
            rows={6}
            required
            hint="The AI will split this into scenes automatically."
          />
        </div>

        <div className="rounded-xl border border-white/8 bg-white/3 p-5 space-y-4">
          <h2 className="text-sm font-semibold text-zinc-300">Creative direction</h2>
          <Input
            label="CTA text"
            placeholder="e.g. Book a free call today"
            value={ctaText}
            onChange={(e) => setCtaText(e.target.value)}
          />
          <Input
            label="Target audience"
            placeholder="e.g. Small business owners, 30–50"
            value={targetAudience}
            onChange={(e) => setTargetAudience(e.target.value)}
          />
          <Input
            label="Visual style"
            placeholder="e.g. Luxury cinematic, bold & modern, minimal clean"
            value={visualStyle}
            onChange={(e) => setVisualStyle(e.target.value)}
          />
        </div>

        <div className="rounded-xl border border-white/8 bg-white/3 p-5 space-y-4">
          <h2 className="text-sm font-semibold text-zinc-300">Output format</h2>
          <div>
            <p className="text-sm font-medium text-zinc-300 mb-2">Aspect ratio</p>
            <div className="grid grid-cols-3 gap-2">
              {formats.map((f) => (
                <button
                  key={f.value}
                  type="button"
                  onClick={() => setFormat(f.value)}
                  className={[
                    'rounded-lg border p-3 text-left transition-all',
                    format === f.value
                      ? 'border-violet-500 bg-violet-500/10 text-white'
                      : 'border-white/8 bg-white/3 text-zinc-400 hover:border-white/20',
                  ].join(' ')}
                >
                  <div className="text-sm font-semibold">{f.label}</div>
                  <div className="text-xs mt-0.5 text-zinc-500">{f.desc}</div>
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="text-sm font-medium text-zinc-300 mb-2">Target duration</p>
            <div className="flex gap-2">
              {durations.map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setDuration(d)}
                  className={[
                    'flex-1 rounded-lg border py-2 text-sm font-medium transition-all',
                    duration === d
                      ? 'border-violet-500 bg-violet-500/10 text-white'
                      : 'border-white/8 bg-white/3 text-zinc-400 hover:border-white/20',
                  ].join(' ')}
                >
                  {d}s
                </button>
              ))}
            </div>
          </div>
        </div>

        {error && (
          <p className="text-sm text-red-400 rounded-lg bg-red-500/10 border border-red-500/20 px-3 py-2">
            {error}
          </p>
        )}

        <div className="flex items-center justify-end gap-3">
          <Link href="/dashboard">
            <Button variant="ghost" type="button">
              Cancel
            </Button>
          </Link>
          <Button type="submit" loading={loading} size="md">
            Create & start generation
          </Button>
        </div>
      </form>
    </div>
  );
}
