import { NextResponse, type NextRequest } from 'next/server';
import { adminDb } from '@/lib/firebase-admin';

interface RouteContext {
  params: Promise<{ projectId: string }>;
}

export async function GET(_request: NextRequest, { params }: RouteContext) {
  try {
    const { projectId } = await params;
    const db = adminDb();

    const [projectSnap, scenesSnap] = await Promise.all([
      db.collection('projects').doc(projectId).get(),
      db
        .collection('projects')
        .doc(projectId)
        .collection('scenes')
        .orderBy('index', 'asc')
        .get(),
    ]);

    if (!projectSnap.exists) {
      return NextResponse.json({ error: 'Project not found' }, { status: 404 });
    }

    const project = { id: projectSnap.id, ...projectSnap.data() };
    const scenes = scenesSnap.docs.map((d) => ({ id: d.id, ...d.data() }));

    let job = null;
    const currentJobId = projectSnap.data()?.currentJobId;
    if (currentJobId) {
      const jobSnap = await db.collection('jobs').doc(currentJobId).get();
      if (jobSnap.exists) job = { id: jobSnap.id, ...jobSnap.data() };
    }

    return NextResponse.json({ project, scenes, job });
  } catch (err) {
    console.error('[GET /api/projects/[projectId]]', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
