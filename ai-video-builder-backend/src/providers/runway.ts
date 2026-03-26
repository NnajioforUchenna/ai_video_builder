import axios from 'axios';
import { config } from '../config';

const RUNWAY_API_BASE = 'https://api.dev.runwayml.com/v1';
const RUNWAY_VERSION = '2024-11-06';

// Cheapest model for testing (5 credits/sec = $0.05/sec)
const MODEL = 'gen4_turbo';

// Max duration cap to limit credit spend during testing
const MAX_DURATION_SEC = 5;

const FORMAT_TO_RATIO: Record<string, string> = {
  '9:16':  '720:1280',
  '16:9':  '1280:720',
  '1:1':   '960:960',
};

interface RunwayTaskResponse {
  id: string;
}

interface RunwayTaskStatus {
  id: string;
  status: 'PENDING' | 'RUNNING' | 'THROTTLED' | 'SUCCEEDED' | 'FAILED';
  output?: string[];
  failure?: string;
}

function headers() {
  return {
    Authorization: `Bearer ${config.runwayApiKey}`,
    'X-Runway-Version': RUNWAY_VERSION,
    'Content-Type': 'application/json',
  };
}

/**
 * Starts a Runway image-to-video task.
 * Returns the task ID.
 */
export async function startRunwayImageToVideoTask(
  imageUrl: string,
  motionPrompt: string,
  durationSec: number,
  format: string
): Promise<string> {
  const duration = Math.min(Math.max(2, durationSec), MAX_DURATION_SEC);
  const ratio = FORMAT_TO_RATIO[format] ?? FORMAT_TO_RATIO['9:16'];

  const response = await axios.post<RunwayTaskResponse>(
    `${RUNWAY_API_BASE}/image_to_video`,
    {
      model: MODEL,
      promptImage: imageUrl,
      promptText: motionPrompt,
      duration,
      ratio,
    },
    { headers: headers(), timeout: 30_000 }
  );

  return response.data.id;
}

/**
 * Polls a Runway task until it succeeds or fails.
 * Polls every 10 seconds, up to 60 attempts (~10 minutes max).
 * Returns the video URL on success.
 */
export async function pollRunwayTask(taskId: string): Promise<string> {
  const maxAttempts = 60;
  const pollIntervalMs = 10_000;

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const response = await axios.get<RunwayTaskStatus>(
      `${RUNWAY_API_BASE}/tasks/${taskId}`,
      { headers: headers(), timeout: 15_000 }
    );

    const task = response.data;

    if (task.status === 'SUCCEEDED') {
      const videoUrl = task.output?.[0];
      if (!videoUrl) throw new Error('Runway task succeeded but returned no video URL');
      return videoUrl;
    }

    if (task.status === 'FAILED') {
      throw new Error(`Runway task failed: ${task.failure ?? 'unknown error'}`);
    }

    // PENDING / RUNNING / THROTTLED — wait and retry
    await new Promise((r) => setTimeout(r, pollIntervalMs));
  }

  throw new Error(`Runway task ${taskId} timed out after ${maxAttempts} polls`);
}
