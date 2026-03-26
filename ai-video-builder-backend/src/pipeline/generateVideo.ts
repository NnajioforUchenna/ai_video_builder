import * as functions from 'firebase-functions/v2/https';
import * as admin from 'firebase-admin';
import { db } from '../lib/admin';
import { enqueueTask } from '../lib/enqueue';
import { updateJobProgress, failJob } from '../lib/progress';
import { mirrorRemoteUrl } from '../lib/storage';
import { startRunwayImageToVideoTask, pollRunwayTask } from '../providers/runway';
import { config } from '../config';
import type { ProjectData, SceneData, GenerateVideoPayload, GenerateVoiceoverPayload } from '../types';

const FieldValue = admin.firestore.FieldValue;

export const generateSceneVideo = functions.onRequest(
  { timeoutSeconds: 540, memory: '512MiB' },
  async (req, res) => {
    if (req.headers['x-cloudtasks-secret'] !== config.cloudTasksSecret) {
      res.status(403).send('Forbidden');
      return;
    }

    const { projectId, jobId, sceneId, totalScenes } =
      req.body as GenerateVideoPayload;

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

      if (!scene.imageUrl) {
        throw new Error(`Scene ${sceneId} has no image URL — cannot generate video`);
      }

      await sceneRef.update({
        status: 'video_generating',
        updatedAt: FieldValue.serverTimestamp(),
      });

      // Start Runway task
      const runwayTaskId = await startRunwayImageToVideoTask(
        scene.imageUrl,
        scene.motionPrompt,
        scene.durationSec,
        project.format
      );

      // Record provider task
      await db.collection('providerTasks').add({
        projectId,
        sceneId,
        provider: 'runway',
        providerTaskId: runwayTaskId,
        type: 'image_to_video',
        status: 'running',
        createdAt: FieldValue.serverTimestamp(),
        updatedAt: FieldValue.serverTimestamp(),
      });

      // Poll until done (blocks the function for up to ~9 min)
      const runwayVideoUrl = await pollRunwayTask(runwayTaskId);

      // Mirror to Storage — Runway URLs expire in 24–48h
      const storagePath = `users/${project.userId}/projects/${projectId}/videos/scene-${String(scene.index).padStart(2, '0')}.mp4`;
      const videoUrl = await mirrorRemoteUrl(runwayVideoUrl, storagePath, 'video/mp4');

      await sceneRef.update({
        status: 'video_generated',
        videoUrl,
        updatedAt: FieldValue.serverTimestamp(),
      });

      // Update job progress (video stage: 40%–60%)
      const videoProgress = 40 + Math.round((1 / totalScenes) * 20);
      await updateJobProgress(jobId, 'image_to_video', videoProgress);

      // Enqueue generate-voiceover
      const payload: GenerateVoiceoverPayload = { projectId, jobId, sceneId, totalScenes };
      await enqueueTask('generate-voiceover', 'generateVoiceover', payload);

      res.status(200).json({ ok: true, videoUrl });
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      console.error('[generateSceneVideo]', err);

      await db
        .collection('projects')
        .doc(projectId)
        .collection('scenes')
        .doc(sceneId)
        .update({ status: 'failed', updatedAt: FieldValue.serverTimestamp() });

      await failJob(jobId, projectId, {
        code: 'RUNWAY_FAILED',
        message,
        retryable: true,
      });

      res.status(500).json({ error: message });
    }
  }
);
