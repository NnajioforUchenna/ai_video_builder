import { NextResponse, type NextRequest } from 'next/server';
import { adminDb } from '@/lib/firebase-admin';

interface RouteContext {
  params: Promise<{ projectId: string }>;
}

export async function GET(_request: NextRequest, { params }: RouteContext) {
  try {
    const { projectId } = await params;
    const db = adminDb();

    const projectSnap = await db.collection('projects').doc(projectId).get();
    if (!projectSnap.exists) {
      return NextResponse.json({ error: 'Project not found' }, { status: 404 });
    }

    const data = projectSnap.data();
    if (data?.status !== 'completed') {
      return NextResponse.json({ error: 'Video is not ready yet' }, { status: 422 });
    }

    const finalVideoUrl = data.finalVideoUrl as string | undefined;
    if (!finalVideoUrl) {
      return NextResponse.json({ error: 'Video URL not available' }, { status: 404 });
    }

    return NextResponse.json({ url: finalVideoUrl });
  } catch (err) {
    console.error('[GET /api/projects/[projectId]/download]', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
