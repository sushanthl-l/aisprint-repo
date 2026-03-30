import { NextRequest, NextResponse } from 'next/server';
import { getCloudflareContext } from '@opennextjs/cloudflare';
import { cookies } from 'next/headers';
import { verifySession } from '@/lib/auth';
import { createMCQ, listMCQs } from '@/lib/services/mcq-service';

async function getSession() {
  const { env } = await getCloudflareContext();
  const cookieStore = await cookies();
  const sessionCookie = cookieStore.get('session')?.value;
  if (!sessionCookie) return null;
  return verifySession(sessionCookie, env.SESSION_SECRET);
}

export async function GET(request: NextRequest) {
  try {
    const session = await getSession();
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { env } = await getCloudflareContext();
    const { searchParams } = new URL(request.url);
    const search = searchParams.get('search') || '';
    const page = Math.max(1, parseInt(searchParams.get('page') || '1'));
    const limit = Math.min(50, Math.max(1, parseInt(searchParams.get('limit') || '10')));

    const result = await listMCQs(env.DB, session.userId, search, page, limit);
    return NextResponse.json(result);
  } catch {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getSession();
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { env } = await getCloudflareContext();
    const body = await request.json() as {
      title: string;
      description?: string;
      question: string;
      choices: { choiceText: string; isCorrect: boolean; orderIndex: number }[];
    };

    const mcq = await createMCQ(env.DB, session.userId, body);
    return NextResponse.json({ mcq }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Internal server error';
    const status = message.includes('required') || message.includes('between') || message.includes('Exactly') ? 400 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
