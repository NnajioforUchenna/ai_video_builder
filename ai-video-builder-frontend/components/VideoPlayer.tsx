'use client';

import { useRef, useState } from 'react';
import { Button } from './ui/Button';

interface VideoPlayerProps {
  url: string;
  thumbnailUrl?: string;
  title?: string;
  onDownload?: () => void;
}

export function VideoPlayer({ url, thumbnailUrl, title, onDownload }: VideoPlayerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);

  function togglePlay() {
    if (!videoRef.current) return;
    if (playing) {
      videoRef.current.pause();
    } else {
      videoRef.current.play();
    }
    setPlaying(!playing);
  }

  return (
    <div className="rounded-xl border border-white/8 bg-white/3 overflow-hidden">
      <div className="relative bg-black aspect-[9/16] max-h-[70vh] mx-auto">
        <video
          ref={videoRef}
          src={url}
          poster={thumbnailUrl}
          className="h-full w-full object-contain"
          onEnded={() => setPlaying(false)}
          playsInline
        />

        <button
          onClick={togglePlay}
          className="absolute inset-0 flex items-center justify-center group"
        >
          <div
            className={[
              'flex h-16 w-16 items-center justify-center rounded-full bg-black/50 backdrop-blur-sm transition-opacity',
              playing ? 'opacity-0 group-hover:opacity-100' : 'opacity-100',
            ].join(' ')}
          >
            {playing ? (
              <svg viewBox="0 0 24 24" className="h-6 w-6 text-white" fill="currentColor">
                <path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z" />
              </svg>
            ) : (
              <svg viewBox="0 0 24 24" className="h-6 w-6 text-white" fill="currentColor">
                <path d="M8 5v14l11-7z" />
              </svg>
            )}
          </div>
        </button>
      </div>

      <div className="p-4 flex items-center justify-between">
        <div>
          {title && <p className="text-sm font-medium text-white">{title}</p>}
          <p className="text-xs text-zinc-500">Final rendered video</p>
        </div>
        <Button
          variant="primary"
          size="sm"
          onClick={onDownload}
          className="gap-2"
        >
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
      </div>
    </div>
  );
}
