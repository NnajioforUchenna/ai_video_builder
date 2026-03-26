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

    const projectSnap = await db.collection('projects').doc(projectId).get();
    if (!projectSnap.exists) {
      return NextResponse.json({ error: 'Project not found' }, { status: 404 });
    }

    const jobRef = db.collection('jobs').doc();
    const now = FieldValue.serverTimestamp();

    await jobRef.set({
      projectId,
      userId: projectSnap.data()?.userId,
      type: 'full_generation',
      status: 'queued',
      stage: 'generate_scenes',
      progress: 0,
      error: null,
      createdAt: now,
      updatedAt: now,
    });

    await db.collection('projects').doc(projectId).update({
      status: 'queued',
      currentJobId: jobRef.id,
      updatedAt: now,
    });

    await enqueueTask('generate-scenes', 'generateScenes', {
      projectId,
      jobId: jobRef.id,
    });

    return NextResponse.json({ projectId, jobId: jobRef.id, status: 'queued' });
  } catch (err) {
    console.error('[POST /api/projects/[projectId]/start]', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
