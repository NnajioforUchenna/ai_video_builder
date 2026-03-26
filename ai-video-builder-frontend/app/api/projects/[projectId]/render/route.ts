import { NextResponse, type NextRequest } from 'next/server';
import { FieldValue } from 'firebase-admin/firestore';
import { adminDb } from '@/lib/firebase-admin';
import { enqueueTask } from '@/lib/tasks';

interface RouteContext {
  params: Promise<{ projectId: string }>;
}

export async function POST(_request: NextRequest, { params }: RouteContext) {
  try {
    const { projectId } = await params;
    const db = adminDb();

    const [projectSnap, scenesSnap] = await Promise.all([
      db.collection('projects').doc(projectId).get(),
      db.collection('projects').doc(projectId).collection('scenes').get(),
    ]);

    if (!projectSnap.exists) {
      return NextResponse.json({ error: 'Project not found' }, { status: 404 });
    }

    const missingVideo = scenesSnap.docs.filter((d) => !d.data().videoUrl);
    if (missingVideo.length > 0) {
      return NextResponse.json(
        { error: `${missingVideo.length} scene(s) have no video yet` },
        { status: 422 }
      );
    }

    // Always create a fresh job for each render so the UI can track it correctly
    const jobRef = db.collection('jobs').doc();
    const now = FieldValue.serverTimestamp();

    await jobRef.set({
      projectId,
      userId: projectSnap.data()?.userId,
      type: 'render',
      status: 'queued',
      stage: 'rendering',
      progress: 90,
      error: null,
      createdAt: now,
      updatedAt: now,
    });

    await db.collection('projects').doc(projectId).update({
      status: 'rendering',
      currentJobId: jobRef.id,
      updatedAt: now,
    });

    await enqueueTask('render-video', 'renderVideo', { projectId, jobId: jobRef.id });

    return NextResponse.json({ projectId, jobId: jobRef.id, status: 'rendering' });
  } catch (err) {
    console.error('[POST /api/projects/[projectId]/render]', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
