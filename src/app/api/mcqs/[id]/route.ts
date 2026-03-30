import { NextRequest, NextResponse } from 'next/server';
import { getCloudflareContext } from '@opennextjs/cloudflare';
import { cookies } from 'next/headers';
import { verifySession } from '@/lib/auth';
import { getMCQById, updateMCQ, deleteMCQ } from '@/lib/services/mcq-service';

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
    const mcq = await getMCQById(env.DB, id, session.userId);
    if (!mcq) return NextResponse.json({ error: 'Not found' }, { status: 404 });

    return NextResponse.json({ mcq });
  } catch {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession();
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { env } = await getCloudflareContext();
    const { id } = await params;
    const body = await request.json() as {
      title: string;
      description?: string;
      question: string;
      choices: { id?: string; choiceText: string; isCorrect: boolean; orderIndex: number }[];
    };

    const mcq = await updateMCQ(env.DB, id, session.userId, body);
    return NextResponse.json({ mcq });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Internal server error';
    if (message === 'MCQ not found') return NextResponse.json({ error: message }, { status: 404 });
    if (message === 'Forbidden') return NextResponse.json({ error: message }, { status: 403 });
    const status = message.includes('required') || message.includes('between') || message.includes('Exactly') ? 400 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession();
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { env } = await getCloudflareContext();
    const { id } = await params;
    await deleteMCQ(env.DB, id, session.userId);
    return NextResponse.json({ success: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Internal server error';
    if (message === 'MCQ not found') return NextResponse.json({ error: message }, { status: 404 });
    if (message === 'Forbidden') return NextResponse.json({ error: message }, { status: 403 });
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
