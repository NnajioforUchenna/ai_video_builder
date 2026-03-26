import * as functions from 'firebase-functions/v2/https';
import * as admin from 'firebase-admin';
import { renderMediaOnCloudrun } from '@remotion/cloudrun/client';
import { db } from '../lib/admin';
import { updateJobProgress, completeJob, failJob } from '../lib/progress';
import { uploadJson } from '../lib/storage';
import { config } from '../config';
import type { ProjectData, SceneData, RenderVideoPayload } from '../types';

const FieldValue = admin.firestore.FieldValue;

interface RemotionScene {
  id: string;
  videoUrl: string;
  audioUrl: string;
  onScreenText: string;
  durationSec: number;
  captionSegments: SceneData['captionSegments'];
}

interface RenderManifest {
  projectId: string;
  fps: number;
  width: number;
  height: number;
  logoUrl?: string;
  scenes: RemotionScene[];
}

const formatDimensions: Record<string, { width: number; height: number }> = {
  '9:16': { width: 1080, height: 1920 },
  '16:9': { width: 1920, height: 1080 },
  '1:1': { width: 1080, height: 1080 },
};

export const renderVideo = functions.onRequest(
  { timeoutSeconds: 540, memory: '256MiB' },
  async (req, res) => {
    console.log('[DEBUG] renderVideo started. Body:', req.body);
    console.log('[DEBUG] Secret match?', req.headers['x-cloudtasks-secret'] === config.cloudTasksSecret);

    if (req.headers['x-cloudtasks-secret'] !== config.cloudTasksSecret) {
      res.status(403).send('Forbidden');
      return;
    }

    const { projectId, jobId } = req.body as RenderVideoPayload;
    if (!projectId || !jobId) {
      console.log('[DEBUG] Missing projectId or jobId! Body was:', req.body);
      res.status(400).send('Missing projectId or jobId');
      return;
    }

    try {
      console.log('[DEBUG] Calling updateJobProgress for rendering...');
      await updateJobProgress(jobId, 'rendering', 90);
      console.log('[DEBUG] updateJobProgress succeeded.');

      const [projectSnap, scenesSnap] = await Promise.all([
        db.collection('projects').doc(projectId).get(),
        db
          .collection('projects')
          .doc(projectId)
          .collection('scenes')
          .orderBy('index', 'asc')
          .get(),
      ]);

      if (!projectSnap.exists) throw new Error(`Project ${projectId} not found`);
      const project = projectSnap.data() as ProjectData;

      // Guard against stale Cloud Tasks retries: if the project already has a
      // newer job running, or is already completed, skip this execution.
      if (project.currentJobId !== jobId) {
        console.log(`[renderVideo] Skipping stale task: project.currentJobId=${project.currentJobId}, this jobId=${jobId}`);
        res.status(200).json({ ok: true, skipped: true });
        return;
      }
      if (project.status === 'completed' && project.finalVideoUrl) {
        console.log(`[renderVideo] Project already completed, skipping.`);
        res.status(200).json({ ok: true, skipped: true });
        return;
      }

      const scenes = scenesSnap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as SceneData),
      }));

      const dims = formatDimensions[project.format] ?? formatDimensions['9:16'];

      // Build Remotion render manifest
      const manifest: RenderManifest = {
        projectId,
        fps: 30,
        ...dims,
        scenes: scenes.map((s) => ({
          id: s.id,
          videoUrl: s.videoUrl ?? '',
          audioUrl: s.audioUrl ?? '',
          onScreenText: s.onScreenText,
          durationSec: s.durationSec,
          captionSegments: s.captionSegments ?? [],
        })),
      };

      const manifestPath = `users/${project.userId}/projects/${projectId}/renders/manifest.json`;
      const manifestSignedUrl = await uploadJson(manifestPath, manifest);

      // Update project to rendering state
      await db.collection('projects').doc(projectId).update({
        status: 'rendering',
        updatedAt: FieldValue.serverTimestamp(),
      });

      await updateJobProgress(jobId, 'rendering', 95);

      if (config.remotionCloudRunUrl && config.remotionServeUrl) {
        console.log(`[DEBUG] Starting Cloud Run render for projectId=${projectId}`);
        // Synchronously invoke Remotion render and wait for completion
        const result = await renderMediaOnCloudrun({
          cloudRunUrl: config.remotionCloudRunUrl,
          region: 'us-central1',
          serveUrl: config.remotionServeUrl,
          composition: 'Main',
          codec: 'h264',
          inputProps: manifest as unknown as Record<string, unknown>,
          outName: `users/${project.userId}/projects/${projectId}/renders/final.mp4`,
          privacy: 'public'
        });

        if (result.type !== 'success') {
          throw new Error(`Cloud Run Render failed or returned non-success type: ${JSON.stringify(result)}`);
        }

        const finalVideoUrl = result.publicUrl || `https://storage.googleapis.com/${result.bucketName}/users/${project.userId}/projects/${projectId}/renders/final.mp4`;
        console.log(`[renderVideo] Render complete in bucket ${result.bucketName}. URL: ${finalVideoUrl}`);

        await Promise.all([
          db.collection('jobs').doc(jobId).update({
            status: 'completed',
            progress: 100,
            stage: 'done',
            updatedAt: FieldValue.serverTimestamp(),
          }),
          db.collection('projects').doc(projectId).update({
            status: 'completed',
            finalVideoUrl,
            updatedAt: FieldValue.serverTimestamp(),
          }),
        ]);
        
      } else {
        // No renderer configured — mark completed with no video so the UI shows manifest-ready state.
        console.warn('[renderVideo] REMOTION_CLOUD_RUN_URL or REMOTION_SERVE_URL missing.');
        await completeJob(jobId, projectId, '', null);
      }

      res.status(200).json({ ok: true, manifestPath, videoUrl: config.remotionCloudRunUrl ? 'generated' : null });
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      console.error('[renderVideo]', err);
      await failJob(jobId, projectId, {
        code: 'RENDER_FAILED',
        message,
        retryable: true,
      });
      res.status(500).json({ error: message });
    }
  }
);
