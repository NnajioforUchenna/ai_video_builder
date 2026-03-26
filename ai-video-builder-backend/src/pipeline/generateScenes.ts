import * as functions from 'firebase-functions/v2/https';
import * as admin from 'firebase-admin';
import { db } from '../lib/admin';
import { enqueueTask } from '../lib/enqueue';
import { updateJobProgress, failJob } from '../lib/progress';
import { scriptToScenes } from '../providers/llm';
import { config } from '../config';
import type { ProjectData, GenerateScenesPayload, GenerateImagePayload } from '../types';



export const generateScenes = functions.onRequest(
  { timeoutSeconds: 300, memory: '512MiB' },
  async (req, res) => {
    // Verify Cloud Tasks secret
    if (req.headers['x-cloudtasks-secret'] !== config.cloudTasksSecret) {
      res.status(403).send('Forbidden');
      return;
    }

    const { projectId, jobId } = req.body as GenerateScenesPayload;
    if (!projectId || !jobId) {
      res.status(400).send('Missing projectId or jobId');
      return;
    }

    try {
      await updateJobProgress(jobId, 'generate_scenes', 5);

      // Fetch project
      const projectSnap = await db.collection('projects').doc(projectId).get();
      if (!projectSnap.exists) throw new Error(`Project ${projectId} not found`);
      const project = projectSnap.data() as ProjectData;

      // Update project status to processing
      await db.collection('projects').doc(projectId).update({
        status: 'processing',
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      });

      // Ask LLM to plan scenes
      const scenes = await scriptToScenes({
        script: project.script,
        ctaText: project.ctaText,
        targetAudience: project.targetAudience,
        visualStyle: project.visualStyle,
        format: project.format,
        durationTargetSec: project.durationTargetSec,
      });

      await updateJobProgress(jobId, 'generate_scenes', 15);

      if (scenes.length === 0) {
        throw new Error('LLM failed to generate any scenes from the script.');
      }

      // Write scene documents to Firestore
      const batch = db.batch();
      const now = admin.firestore.FieldValue.serverTimestamp();
      const sceneRefs: admin.firestore.DocumentReference[] = [];

      for (const scene of scenes) {
        const ref = db
          .collection('projects')
          .doc(projectId)
          .collection('scenes')
          .doc();
        sceneRefs.push(ref);
        batch.set(ref, {
          ...scene,
          status: 'created',
          imageUrl: null,
          videoUrl: null,
          audioUrl: null,
          captionSegments: [],
          createdAt: now,
          updatedAt: now,
        });
      }

      await batch.commit();
      await updateJobProgress(jobId, 'image_generation', 20);

      // Enqueue generate-image task for each scene
      const totalScenes = scenes.length;
      for (let i = 0; i < sceneRefs.length; i++) {
        const payload: GenerateImagePayload = {
          projectId,
          jobId,
          sceneId: sceneRefs[i].id,
          totalScenes,
        };
        await enqueueTask('generate-image', 'generateImage', payload, i * 2);
      }

      res.status(200).json({ ok: true, sceneCount: scenes.length });
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      console.error('[generateScenes]', err);
      await failJob(jobId, projectId, {
        code: 'SCENE_GENERATION_FAILED',
        message,
        retryable: true,
      });
      res.status(500).json({ error: message });
    }
  }
);
