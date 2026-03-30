import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { getCloudflareContext } from '@opennextjs/cloudflare';
import { verifySession } from '@/lib/auth';
import { LogoutButton } from '@/components/auth/logout-button';

export default async function Home() {
  const cookieStore = await cookies();
  const sessionCookie = cookieStore.get('session')?.value;

  if (!sessionCookie) {
    redirect('/login');
  }

  const { env } = await getCloudflareContext();
  const session = await verifySession(sessionCookie, env.SESSION_SECRET);

  if (!session) {
    redirect('/login');
  }

  return (
    <div className="min-h-screen p-8">
      <div className="max-w-4xl mx-auto">
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold">Welcome, {session.firstName}!</h1>
            <p className="text-muted-foreground">{session.email}</p>
          </div>
          <LogoutButton />
        </div>

        <div className="grid gap-4">
          <div className="p-6 border rounded-lg">
            <h2 className="text-xl font-semibold mb-2">QuizMaker Dashboard</h2>
            <p className="text-muted-foreground">
              You are successfully authenticated. Start creating your quizzes!
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
