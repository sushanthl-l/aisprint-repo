import { NextRequest, NextResponse } from 'next/server';
import { getCloudflareContext } from '@opennextjs/cloudflare';
import { createUser, getUserByEmail } from '@/lib/services/user-service';
import { hashPassword, createSession, createSessionCookie } from '@/lib/auth';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json() as { firstName: string; lastName: string; email: string; password: string };
    const { firstName, lastName, email, password } = body;
    
    if (!firstName || !lastName || !email || !password) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      );
    }
    
    const { env } = await getCloudflareContext();
    const db = env.DB;
    
    const existingUser = await getUserByEmail(db, email);
    if (existingUser) {
      return NextResponse.json(
        { error: 'Email already exists' },
        { status: 409 }
      );
    }
    
    const passwordHash = await hashPassword(password);
    
    const user = await createUser(db, {
      email,
      passwordHash,
      firstName,
      lastName,
    });
    
    const sessionValue = await createSession({
      id: user.id,
      email: user.email,
      firstName: user.first_name,
      lastName: user.last_name,
    }, env.SESSION_SECRET);
    
    const response = NextResponse.json({
      user: {
        id: user.id,
        email: user.email,
        firstName: user.first_name,
        lastName: user.last_name,
      },
    });
    
    response.headers.set('Set-Cookie', createSessionCookie(sessionValue));
    
    return response;
  } catch (error) {
    console.error('Signup error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
