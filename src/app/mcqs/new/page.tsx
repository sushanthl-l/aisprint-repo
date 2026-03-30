import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import { getCloudflareContext } from '@opennextjs/cloudflare';
import { verifySession } from '@/lib/auth';
import { MCQForm } from '@/components/mcq/mcq-form';
import { Button } from '@/components/ui/button';
import { ArrowLeft } from 'lucide-react';

export default async function NewMCQPage() {
  const cookieStore = await cookies();
  const sessionCookie = cookieStore.get('session')?.value;
  if (!sessionCookie) redirect('/login');

  const { env } = await getCloudflareContext();
  const session = await verifySession(sessionCookie, env.SESSION_SECRET);
  if (!session) redirect('/login');

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-2xl mx-auto px-4 py-8">
        <div className="mb-6">
          <Link href="/mcqs">
            <Button variant="ghost" size="sm" className="gap-1 pl-0">
              <ArrowLeft className="h-4 w-4" /> Back to MCQs
            </Button>
          </Link>
        </div>
        <MCQForm mode="create" />
      </div>
    </div>
  );
}
