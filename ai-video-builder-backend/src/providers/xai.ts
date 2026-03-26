import axios from 'axios';
import { config } from '../config';

const XAI_API_BASE = 'https://api.x.ai/v1';

interface XaiGenerationResponse {
  request_id: string;
}

interface XaiTaskResponse {
  status: 'pending' | 'done' | 'expired' | 'failed';
  video?: {
    url: string;
    duration: number;
    respect_moderation: boolean;
  };
  model: string;
}

function headers() {
  return {
    Authorization: `Bearer ${config.xaiApiKey}`,
    'Content-Type': 'application/json',
  };
}

/**
 * Starts an xAI grok-imagine-video task.
 * Returns the request ID.
 */
export async function startXaiImageToVideoTask(
  imageUrl: string,
  motionPrompt: string,
  durationSec: number
): Promise<string> {
  // xAI duration must be 1-15 seconds.
  const duration = Math.min(Math.max(1, durationSec), 15);

  const response = await axios.post<XaiGenerationResponse>(
    `${XAI_API_BASE}/videos/generations`,
    {
      model: 'grok-imagine-video',
      prompt: motionPrompt,
      image: { url: imageUrl },
      duration,
    },
    { headers: headers(), timeout: 30_000 }
  );

  return response.data.request_id;
}

/**
 * Polls an xAI video task until it succeeds or fails.
 * Polls every 10 seconds, up to 60 attempts (~10 minutes max).
 * Returns the video URL on success.
 */
export async function pollXaiTask(requestId: string): Promise<string> {
  const maxAttempts = 60;
  const pollIntervalMs = 10_000;

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const response = await axios.get<XaiTaskResponse>(
      `${XAI_API_BASE}/videos/${requestId}`,
      { headers: headers(), timeout: 15_000 }
    );

    const task = response.data;

    if (task.status === 'done') {
      const videoUrl = task.video?.url;
      if (!videoUrl) throw new Error('xAI task succeeded but returned no video URL');
      return videoUrl;
    }

    if (task.status === 'failed' || task.status === 'expired') {
      throw new Error(`xAI task ${task.status}`);
    }

    // pending — wait and retry
    await new Promise((r) => setTimeout(r, pollIntervalMs));
  }

  throw new Error(`xAI task ${requestId} timed out after ${maxAttempts} polls`);
}
