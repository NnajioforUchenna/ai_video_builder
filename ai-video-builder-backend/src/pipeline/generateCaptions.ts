import * as functions from 'firebase-functions/v2/https';
import * as admin from 'firebase-admin';
import { db } from '../lib/admin';
import { enqueueTask } from '../lib/enqueue';
import { updateJobProgress, failJob } from '../lib/progress';
import { uploadJson } from '../lib/storage';
import { config } from '../config';
import type {
  ProjectData,
  SceneData,
  CaptionSegment,
  GenerateCaptionsPayload,
  RenderVideoPayload,
} from '../types';

const FieldValue = admin.firestore.FieldValue;

/**
 * Builds word-level caption segments from voiceover text and duration.
 * Uses even word distribution across the duration — a simple but accurate
 * approximation when true alignment isn't available.
 */
function buildCaptionSegments(text: string, durationSec: number): CaptionSegment[] {
  const words = text.trim().split(/\s+/);
  const segmentSize = 4; // words per caption
  const segments: CaptionSegment[] = [];
  const totalSegments = Math.ceil(words.length / segmentSize);
  const segmentDuration = durationSec / totalSegments;

  for (let i = 0; i < words.length; i += segmentSize) {
    const chunk = words.slice(i, i + segmentSize).join(' ');
    const segIdx = Math.floor(i / segmentSize);
    segments.push({
      text: chunk,
      startSec: parseFloat((segIdx * segmentDuration).toFixed(2)),
      endSec: parseFloat(Math.min((segIdx + 1) * segmentDuration, durationSec).toFixed(2)),
    });
  }

  return segments;
}

export const generateCaptions = functions.onRequest(
  { timeoutSeconds: 60, memory: '256MiB' },
  async (req, res) => {
    if (req.headers['x-cloudtasks-secret'] !== config.cloudTasksSecret) {
      res.status(403).send('Forbidden');
      return;
    }

    const { projectId, jobId, sceneId, totalScenes } =
      req.body as GenerateCaptionsPayload;

    if (!projectId || !jobId || !sceneId) {
      res.status(400).send('Missing required fields');
      return;
    }

    try {
      const sceneRef = db
        .collection('projects')
        .doc(projectId)
        .collection('scenes')
        .doc(sceneId);

      const [sceneSnap, projectSnap] = await Promise.all([
        sceneRef.get(),
        db.collection('projects').doc(projectId).get(),
      ]);

      if (!sceneSnap.exists) throw new Error(`Scene ${sceneId} not found`);
      const scene = sceneSnap.data() as SceneData;
      const project = projectSnap.data() as ProjectData;

      const captionSegments = buildCaptionSegments(scene.voiceover, scene.durationSec);

      const storagePath = `users/${project.userId}/projects/${projectId}/captions/scene-${String(scene.index).padStart(2, '0')}.json`;
      await uploadJson(storagePath, captionSegments);

      await sceneRef.update({
        status: 'ready',
        captionSegments,
        updatedAt: FieldValue.serverTimestamp(),
      });

      // Update job progress (captions stage: 75%–85%)
      const captionsProgress = 75 + Math.round((1 / totalScenes) * 10);
      await updateJobProgress(jobId, 'captions', captionsProgress);

      // Check if ALL scenes are now ready
      const scenesSnap = await db
        .collection('projects')
        .doc(projectId)
        .collection('scenes')
        .get();

      const allReady = scenesSnap.docs.every((d) => d.data().status === 'ready');

      if (allReady) {
        const payload: RenderVideoPayload = { projectId, jobId };
        await enqueueTask('render-video', 'renderVideo', payload);
        await updateJobProgress(jobId, 'render_manifest', 88);
      }

      res.status(200).json({ ok: true, allReady });
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      console.error('[generateCaptions]', err);

      await db
        .collection('projects')
        .doc(projectId)
        .collection('scenes')
        .doc(sceneId)
        .update({ status: 'failed', updatedAt: FieldValue.serverTimestamp() });

      await failJob(jobId, projectId, {
        code: 'CAPTIONS_FAILED',
        message,
        retryable: true,
      });

      res.status(500).json({ error: message });
    }
  }
);
