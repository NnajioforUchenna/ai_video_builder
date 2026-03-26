import * as functions from 'firebase-functions/v2/https';
import * as admin from 'firebase-admin';
import { db } from '../lib/admin';
import { enqueueTask } from '../lib/enqueue';
import { updateJobProgress, failJob } from '../lib/progress';
import { uploadBuffer } from '../lib/storage';
import { generateVoiceoverAudio, estimateAudioDuration } from '../providers/tts';
import { config } from '../config';
import type { ProjectData, SceneData, GenerateVoiceoverPayload, GenerateCaptionsPayload } from '../types';

const FieldValue = admin.firestore.FieldValue;

export const generateVoiceover = functions.onRequest(
  { timeoutSeconds: 120, memory: '512MiB' },
  async (req, res) => {
    if (req.headers['x-cloudtasks-secret'] !== config.cloudTasksSecret) {
      res.status(403).send('Forbidden');
      return;
    }

    const { projectId, jobId, sceneId, totalScenes } =
      req.body as GenerateVoiceoverPayload;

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

      await sceneRef.update({
        status: 'audio_generating',
        updatedAt: FieldValue.serverTimestamp(),
      });

      const audioBuffer = await generateVoiceoverAudio(scene.voiceover);

      const storagePath = `users/${project.userId}/projects/${projectId}/audio/scene-${String(scene.index).padStart(2, '0')}.mp3`;
      const audioUrl = await uploadBuffer(storagePath, audioBuffer, 'audio/mpeg');

      const durationSec = estimateAudioDuration(scene.voiceover);

      await sceneRef.update({
        status: 'audio_generated',
        audioUrl,
        durationSec,
        updatedAt: FieldValue.serverTimestamp(),
      });

      // Update job progress (TTS stage: 60%–75%)
      const ttsProgress = 60 + Math.round((1 / totalScenes) * 15);
      await updateJobProgress(jobId, 'tts', ttsProgress);

      // Enqueue generate-captions
      const payload: GenerateCaptionsPayload = {
        projectId,
        jobId,
        sceneId,
        totalScenes,
      };
      await enqueueTask('generate-captions', 'generateCaptions', payload);

      res.status(200).json({ ok: true, audioUrl, durationSec });
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      console.error('[generateVoiceover]', err);

      await db
        .collection('projects')
        .doc(projectId)
        .collection('scenes')
        .doc(sceneId)
        .update({ status: 'failed', updatedAt: FieldValue.serverTimestamp() });

      await failJob(jobId, projectId, {
        code: 'TTS_FAILED',
        message,
        retryable: true,
      });

      res.status(500).json({ error: message });
    }
  }
);
