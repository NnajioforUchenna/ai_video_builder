'use client';

import { useState, useRef, useEffect } from 'react';
import type { Scene } from '@/lib/types';
import { StatusBadge } from './ui/Badge';
import { Button } from './ui/Button';

type PlayerMode = 'video' | 'audio' | 'combined' | null;

interface SceneCardProps {
  scene: Scene;
  projectId: string;
  onRegenerateImage?: (sceneId: string) => Promise<void>;
  onRegenerateVideo?: (sceneId: string) => Promise<void>;
  onRegenerateVoiceover?: (sceneId: string) => Promise<void>;
  onRegenerateCaptions?: (sceneId: string) => Promise<void>;
}

export function SceneCard({
  scene,
  onRegenerateImage,
  onRegenerateVideo,
  onRegenerateVoiceover,
  onRegenerateCaptions,
}: SceneCardProps) {
  const [imageLoading, setImageLoading] = useState(false);
  const [videoLoading, setVideoLoading] = useState(false);
  const [voiceoverLoading, setVoiceoverLoading] = useState(false);
  const [captionsLoading, setCaptionsLoading] = useState(false);
  const [retryError, setRetryError] = useState<string | null>(null);
  const [playerMode, setPlayerMode] = useState<PlayerMode>(null);

  const videoRef = useRef<HTMLVideoElement>(null);
  const combinedAudioRef = useRef<HTMLAudioElement>(null);

  // Reset player when scene assets change
  useEffect(() => {
    setPlayerMode(null);
  }, [scene.videoUrl, scene.audioUrl]);

  async function handleRegenerateImage() {
    if (!onRegenerateImage) return;
    setRetryError(null);
    setImageLoading(true);
    try { await onRegenerateImage(scene.id); }
    catch (e) { setRetryError(e instanceof Error ? e.message : 'Failed to retry'); }
    finally { setImageLoading(false); }
  }

  async function handleRegenerateVideo() {
    if (!onRegenerateVideo) return;
    setRetryError(null);
    setVideoLoading(true);
    try { await onRegenerateVideo(scene.id); }
    catch (e) { setRetryError(e instanceof Error ? e.message : 'Failed to retry'); }
    finally { setVideoLoading(false); }
  }

  async function handleRegenerateVoiceover() {
    if (!onRegenerateVoiceover) return;
    setRetryError(null);
    setVoiceoverLoading(true);
    try { await onRegenerateVoiceover(scene.id); }
    catch (e) { setRetryError(e instanceof Error ? e.message : 'Failed to retry'); }
    finally { setVoiceoverLoading(false); }
  }

  async function handleRegenerateCaptions() {
    if (!onRegenerateCaptions) return;
    setRetryError(null);
    setCaptionsLoading(true);
    try { await onRegenerateCaptions(scene.id); }
    catch (e) { setRetryError(e instanceof Error ? e.message : 'Failed to retry'); }
    finally { setCaptionsLoading(false); }
  }

  function switchMode(mode: PlayerMode) {
    // Stop any playing video before switching
    if (videoRef.current) {
      videoRef.current.pause();
      videoRef.current.currentTime = 0;
    }
    if (combinedAudioRef.current) {
      combinedAudioRef.current.pause();
      combinedAudioRef.current.currentTime = 0;
    }
    setPlayerMode(prev => prev === mode ? null : mode);
  }

  const needsImage = !scene.imageUrl;
  const needsVideo = !!scene.imageUrl && !scene.videoUrl;
  const needsVoiceover = !!scene.videoUrl && !scene.audioUrl;
  const needsCaptions =
    !!scene.audioUrl &&
    scene.status !== 'ready' &&
    (!scene.captionSegments || scene.captionSegments.length === 0);
  const isFailed = scene.status === 'failed';
  const showRetry = isFailed || needsImage || needsVideo || needsVoiceover || needsCaptions;

  const hasVideo = !!scene.videoUrl;
  const hasAudio = !!scene.audioUrl;

  return (
    <div className="rounded-xl border border-white/8 bg-white/3 overflow-hidden">
      {/* ── Thumbnail / Player area ── */}
      <div className="relative aspect-[9/16] bg-zinc-900">

        {/* Base: image or placeholder */}
        {scene.imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={scene.imageUrl}
            alt={`Scene ${scene.index}`}
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-zinc-600">
            <svg viewBox="0 0 24 24" className="h-8 w-8" fill="none">
              <rect x="3" y="3" width="18" height="18" rx="2" stroke="currentColor" strokeWidth="1.5" />
              <circle cx="8.5" cy="8.5" r="1.5" fill="currentColor" />
              <path d="M3 15l5-5 4 4 3-3 6 6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <span className="text-xs">No image yet</span>
          </div>
        )}

        {/* Video-only player (muted) */}
        {playerMode === 'video' && hasVideo && (
          <video
            ref={videoRef}
            src={scene.videoUrl!}
            className="absolute inset-0 h-full w-full object-cover"
            autoPlay
            muted
            controls
            playsInline
            onEnded={() => setPlayerMode(null)}
          />
        )}

        {/* Audio-only: keep image visible, overlay waveform indicator */}
        {playerMode === 'audio' && hasAudio && (
          <div className="absolute inset-0 flex flex-col items-end justify-end p-3 bg-black/30">
            <div className="w-full rounded-lg bg-black/70 backdrop-blur-sm px-2 py-1">
              <audio
                src={scene.audioUrl!}
                controls
                autoPlay
                className="w-full h-8"
                style={{ colorScheme: 'dark' }}
                onEnded={() => setPlayerMode(null)}
              />
            </div>
          </div>
        )}

        {/* Combined player: video + synced audio */}
        {playerMode === 'combined' && hasVideo && (
          <>
            <video
              ref={videoRef}
              src={scene.videoUrl!}
              className="absolute inset-0 h-full w-full object-cover"
              autoPlay
              muted
              controls
              playsInline
              onPlay={() => combinedAudioRef.current?.play()}
              onPause={() => combinedAudioRef.current?.pause()}
              onSeeked={() => {
                if (combinedAudioRef.current && videoRef.current) {
                  combinedAudioRef.current.currentTime = videoRef.current.currentTime;
                }
              }}
              onEnded={() => {
                if (combinedAudioRef.current) {
                  combinedAudioRef.current.pause();
                  combinedAudioRef.current.currentTime = 0;
                }
                setPlayerMode(null);
              }}
            />
            {hasAudio && (
              <audio ref={combinedAudioRef} src={scene.audioUrl!} preload="auto" />
            )}
          </>
        )}

        {/* Scene number badge */}
        <div className="absolute top-2 left-2">
          <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-black/60 text-xs font-bold text-white backdrop-blur-sm">
            {scene.index}
          </span>
        </div>

        {/* Status badge */}
        <div className="absolute top-2 right-2">
          <StatusBadge status={scene.status} />
        </div>
      </div>

      {/* ── Player selector tabs ── */}
      {(hasVideo || hasAudio) && (
        <div className="flex border-b border-white/8">
          {hasVideo && (
            <button
              onClick={() => switchMode('video')}
              className={`flex-1 py-1.5 text-xs font-medium transition-colors flex items-center justify-center gap-1 ${
                playerMode === 'video'
                  ? 'bg-violet-500/20 text-violet-300 border-b-2 border-violet-400'
                  : 'text-zinc-500 hover:text-zinc-300'
              }`}
              title="Video only (no audio)"
            >
              <svg viewBox="0 0 24 24" className="h-3 w-3" fill="currentColor">
                <path d="M17 10.5V7a1 1 0 0 0-1-1H4a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-3.5l4 4v-11l-4 4z"/>
              </svg>
              Video
            </button>
          )}
          {hasAudio && (
            <button
              onClick={() => switchMode('audio')}
              className={`flex-1 py-1.5 text-xs font-medium transition-colors flex items-center justify-center gap-1 ${
                playerMode === 'audio'
                  ? 'bg-emerald-500/20 text-emerald-300 border-b-2 border-emerald-400'
                  : 'text-zinc-500 hover:text-zinc-300'
              }`}
              title="Audio only (TTS voiceover)"
            >
              <svg viewBox="0 0 24 24" className="h-3 w-3" fill="currentColor">
                <path d="M12 3v10.55A4 4 0 1014 17V7h4V3h-6z"/>
              </svg>
              Audio
            </button>
          )}
          {hasVideo && hasAudio && (
            <button
              onClick={() => switchMode('combined')}
              className={`flex-1 py-1.5 text-xs font-medium transition-colors flex items-center justify-center gap-1 ${
                playerMode === 'combined'
                  ? 'bg-blue-500/20 text-blue-300 border-b-2 border-blue-400'
                  : 'text-zinc-500 hover:text-zinc-300'
              }`}
              title="Combined (video + audio synced)"
            >
              <svg viewBox="0 0 24 24" className="h-3 w-3" fill="none">
                <path d="M15 10l4.553-2.276A1 1 0 0121 8.723v6.554a1 1 0 01-1.447.894L15 14M3 8a1 1 0 011-1h10a1 1 0 011 1v8a1 1 0 01-1 1H4a1 1 0 01-1-1V8z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
              Combined
            </button>
          )}
        </div>
      )}

      {/* ── Info + retry section ── */}
      <div className="p-4 space-y-3">
        {scene.onScreenText && (
          <p className="text-sm font-medium text-white line-clamp-2">
            &ldquo;{scene.onScreenText}&rdquo;
          </p>
        )}

        {scene.voiceover && (
          <p className="text-xs text-zinc-500 line-clamp-2">{scene.voiceover}</p>
        )}

        <div className="flex items-center justify-between text-xs text-zinc-600">
          <span>{scene.durationSec}s</span>
          <div className="flex items-center gap-2">
            {hasVideo && (
              <span className="flex items-center gap-1 text-violet-400">
                <svg viewBox="0 0 24 24" className="h-3 w-3" fill="currentColor">
                  <path d="M17 10.5V7a1 1 0 0 0-1-1H4a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-3.5l4 4v-11l-4 4z"/>
                </svg>
                Video
              </span>
            )}
            {hasAudio && (
              <span className="flex items-center gap-1 text-emerald-500">
                <svg viewBox="0 0 24 24" className="h-3 w-3" fill="currentColor">
                  <path d="M12 3v10.55A4 4 0 1014 17V7h4V3h-6z"/>
                </svg>
                Audio
              </span>
            )}
          </div>
        </div>

        {showRetry && (
          <div className="space-y-1.5">
            <p className="text-xs font-medium text-zinc-500">Retry stage</p>
            <div className="grid grid-cols-2 gap-1.5">
              {(needsImage || (isFailed && !scene.imageUrl)) && onRegenerateImage && (
                <Button variant="secondary" size="sm" loading={imageLoading} onClick={handleRegenerateImage} className="text-xs">
                  Image
                </Button>
              )}
              {(needsVideo || (isFailed && scene.imageUrl && !scene.videoUrl)) && onRegenerateVideo && (
                <Button variant="secondary" size="sm" loading={videoLoading} onClick={handleRegenerateVideo} className="text-xs">
                  Video
                </Button>
              )}
              {(needsVoiceover || (isFailed && scene.videoUrl && !scene.audioUrl)) && onRegenerateVoiceover && (
                <Button variant="secondary" size="sm" loading={voiceoverLoading} onClick={handleRegenerateVoiceover} className="text-xs">
                  Voiceover
                </Button>
              )}
              {(needsCaptions || (isFailed && scene.audioUrl)) && onRegenerateCaptions && (
                <Button variant="secondary" size="sm" loading={captionsLoading} onClick={handleRegenerateCaptions} className="text-xs">
                  Captions
                </Button>
              )}
            </div>
            {retryError && (
              <p className="text-xs text-red-400">{retryError}</p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
