import { NextResponse, type NextRequest } from 'next/server';
import { FieldValue } from 'firebase-admin/firestore';
import { adminDb } from '@/lib/firebase-admin';
import { enqueueTask } from '@/lib/tasks';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      title,
      script,
      format,
      durationTargetSec,
      userId,
      ctaText,
      targetAudience,
      visualStyle,
      brandProfileId,
    } = body;

    if (!title || !script || !format || !durationTargetSec || !userId) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    const db = adminDb();
    const projectRef = db.collection('projects').doc();
    const jobRef = db.collection('jobs').doc();
    const now = FieldValue.serverTimestamp();

    await projectRef.set({
      userId,
      title,
      script,
      format,
      durationTargetSec,
      ctaText: ctaText ?? '',
      targetAudience: targetAudience ?? '',
      visualStyle: visualStyle ?? '',
      brandProfileId: brandProfileId ?? null,
      status: 'queued',
      finalVideoUrl: null,
      thumbnailUrl: null,
      currentJobId: jobRef.id,
      createdAt: now,
      updatedAt: now,
    });

    await jobRef.set({
      projectId: projectRef.id,
      userId,
      type: 'full_generation',
      status: 'queued',
      stage: 'generate_scenes',
      progress: 0,
      error: null,
      createdAt: now,
      updatedAt: now,
    });

    // Kick off pipeline: enqueue the first Cloud Task
    await enqueueTask('generate-scenes', 'generateScenes', {
      projectId: projectRef.id,
      jobId: jobRef.id,
    });

    return NextResponse.json({
      projectId: projectRef.id,
      jobId: jobRef.id,
      status: 'queued',
    });
  } catch (err) {
    console.error('[POST /api/projects]', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
