import { NextRequest, NextResponse } from 'next/server';
import { getCloudflareContext } from '@opennextjs/cloudflare';
import { cookies } from 'next/headers';
import { verifySession } from '@/lib/auth';
import { recordAttempt, getAttempts } from '@/lib/services/mcq-service';

async function getSession() {
  const { env } = await getCloudflareContext();
  const cookieStore = await cookies();
  const sessionCookie = cookieStore.get('session')?.value;
  if (!sessionCookie) return null;
  return verifySession(sessionCookie, env.SESSION_SECRET);
}

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession();
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { env } = await getCloudflareContext();
    const { id } = await params;
    const attempts = await getAttempts(env.DB, id, session.userId);
    return NextResponse.json({ attempts });
  } catch {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession();
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { env } = await getCloudflareContext();
    const { id } = await params;
    const body = await request.json() as { selectedChoiceId: string };

    if (!body.selectedChoiceId) {
      return NextResponse.json({ error: 'selectedChoiceId is required' }, { status: 400 });
    }

    const attempt = await recordAttempt(env.DB, id, session.userId, body.selectedChoiceId);
    return NextResponse.json({ attempt }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Internal server error';
    if (message === 'MCQ not found') return NextResponse.json({ error: message }, { status: 404 });
    if (message === 'Invalid choice') return NextResponse.json({ error: message }, { status: 400 });
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
