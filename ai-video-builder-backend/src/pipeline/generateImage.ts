import * as functions from 'firebase-functions/v2/https';
import * as admin from 'firebase-admin';
import { db } from '../lib/admin';
import { enqueueTask } from '../lib/enqueue';
import { updateJobProgress, failJob } from '../lib/progress';
import { uploadBuffer } from '../lib/storage';
import { generateSceneImage } from '../providers/imageGen';
import { config } from '../config';
import type { ProjectData, SceneData, GenerateImagePayload, GenerateVideoPayload } from '../types';

const FieldValue = admin.firestore.FieldValue;

export const generateImage = functions.onRequest(
  { timeoutSeconds: 300, memory: '512MiB' },
  async (req, res) => {
    if (req.headers['x-cloudtasks-secret'] !== config.cloudTasksSecret) {
      res.status(403).send('Forbidden');
      return;
    }

    const { projectId, jobId, sceneId, totalScenes } =
      req.body as GenerateImagePayload;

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

      await sceneRef.update({
        status: 'image_generating',
        updatedAt: FieldValue.serverTimestamp(),
      });

      const [sceneSnap, projectSnap] = await Promise.all([
        sceneRef.get(),
        db.collection('projects').doc(projectId).get(),
      ]);

      if (!sceneSnap.exists) throw new Error(`Scene ${sceneId} not found`);
      const scene = sceneSnap.data() as SceneData;
      const project = projectSnap.data() as ProjectData;

      // Generate image via DALL-E 3
      const imageBuffer = await generateSceneImage(scene.imagePrompt, project.format);

      // Save to Storage
      const storagePath = `users/${project.userId}/projects/${projectId}/images/scene-${String(scene.index).padStart(2, '0')}.png`;
      const imageUrl = await uploadBuffer(storagePath, imageBuffer, 'image/png');

      await sceneRef.update({
        status: 'image_generated',
        imageUrl,
        updatedAt: FieldValue.serverTimestamp(),
      });

      // Update job progress (image_generation stage spans 20%–40%)
      const imagesProgress = 20 + Math.round((1 / totalScenes) * 20);
      await updateJobProgress(jobId, 'image_generation', imagesProgress);

      // Enqueue generate-scene-video
      const payload: GenerateVideoPayload = {
        projectId,
        jobId,
        sceneId,
        totalScenes,
      };
      await enqueueTask('generate-scene-video', 'generateSceneVideo', payload);

      res.status(200).json({ ok: true, imageUrl });
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      console.error('[generateImage]', err);

      // Mark scene failed but don't kill the whole job (other scenes may succeed)
      await db
        .collection('projects')
        .doc(projectId)
        .collection('scenes')
        .doc(sceneId)
        .update({
          status: 'failed',
          updatedAt: FieldValue.serverTimestamp(),
        });

      await failJob(jobId, projectId, {
        code: 'IMAGE_GENERATION_FAILED',
        message,
        retryable: true,
      });

      res.status(500).json({ error: message });
    }
  }
);
