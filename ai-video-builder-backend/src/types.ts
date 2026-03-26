export type ProjectStatus =
  | 'draft'
  | 'queued'
  | 'processing'
  | 'rendering'
  | 'completed'
  | 'failed';

export type SceneStatus =
  | 'created'
  | 'image_generating'
  | 'image_generated'
  | 'video_generating'
  | 'video_generated'
  | 'audio_generating'
  | 'audio_generated'
  | 'caption_generated'
  | 'ready'
  | 'failed';

export type VideoFormat = '9:16' | '16:9' | '1:1';

export interface ProjectData {
  userId: string;
  title: string;
  script: string;
  format: VideoFormat;
  durationTargetSec: number;
  ctaText?: string;
  targetAudience?: string;
  visualStyle?: string;
  brandProfileId?: string | null;
  status: ProjectStatus;
  finalVideoUrl: string | null;
  thumbnailUrl: string | null;
  currentJobId: string | null;
}

export interface SceneData {
  index: number;
  voiceover: string;
  onScreenText: string;
  imagePrompt: string;
  motionPrompt: string;
  durationSec: number;
  status: SceneStatus;
  imageUrl?: string | null;
  videoUrl?: string | null;
  audioUrl?: string | null;
  captionSegments?: CaptionSegment[];
}

export interface CaptionSegment {
  text: string;
  startSec: number;
  endSec: number;
}

export interface JobData {
  projectId: string;
  userId: string;
  type: string;
  status: 'queued' | 'running' | 'completed' | 'failed';
  stage: string;
  progress: number;
  error: JobError | null;
}

export interface JobError {
  code: string;
  message: string;
  retryable: boolean;
  providerTaskId?: string;
}

// Payloads sent in Cloud Task bodies
export interface GenerateScenesPayload {
  projectId: string;
  jobId: string;
}

export interface GenerateImagePayload {
  projectId: string;
  jobId: string;
  sceneId: string;
  totalScenes: number;
}

export interface GenerateVideoPayload {
  projectId: string;
  jobId: string;
  sceneId: string;
  totalScenes: number;
}

export interface GenerateVoiceoverPayload {
  projectId: string;
  jobId: string;
  sceneId: string;
  totalScenes: number;
}

export interface GenerateCaptionsPayload {
  projectId: string;
  jobId: string;
  sceneId: string;
  totalScenes: number;
}

export interface RenderVideoPayload {
  projectId: string;
  jobId: string;
}
