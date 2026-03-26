import { NextResponse, type NextRequest } from 'next/server';
import { FieldValue } from 'firebase-admin/firestore';
import { adminDb } from '@/lib/firebase-admin';
import { enqueueTask } from '@/lib/tasks';

interface RouteContext {
  params: Promise<{ projectId: string; sceneId: string }>;
}

export async function POST(_request: NextRequest, { params }: RouteContext) {
  try {
    const { projectId, sceneId } = await params;
    const db = adminDb();

    const projectSnap = await db.collection('projects').doc(projectId).get();
    if (!projectSnap.exists) {
      return NextResponse.json({ error: 'Project not found' }, { status: 404 });
    }

    const sceneRef = db
      .collection('projects')
      .doc(projectId)
      .collection('scenes')
      .doc(sceneId);

    const sceneSnap = await sceneRef.get();
    if (!sceneSnap.exists) {
      return NextResponse.json({ error: 'Scene not found' }, { status: 404 });
    }

    if (!sceneSnap.data()?.imageUrl) {
      return NextResponse.json(
        { error: 'Scene has no image — regenerate image first' },
        { status: 422 }
      );
    }

    await sceneRef.update({
      status: 'image_generated',
      videoUrl: null,
      audioUrl: null,
      captionSegments: [],
      updatedAt: FieldValue.serverTimestamp(),
    });

    const jobId = projectSnap.data()?.currentJobId as string;
    const scenesSnap = await db
      .collection('projects')
      .doc(projectId)
      .collection('scenes')
      .get();

    await enqueueTask('generate-scene-video', 'generateSceneVideo', {
      projectId,
      jobId,
      sceneId,
      totalScenes: scenesSnap.size,
    });

    return NextResponse.json({ projectId, sceneId, status: 'queued' });
  } catch (err) {
    console.error('[POST regenerate-video]', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
