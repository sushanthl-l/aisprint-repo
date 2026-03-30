import { cookies } from 'next/headers';
import { redirect, notFound } from 'next/navigation';
import Link from 'next/link';
import { getCloudflareContext } from '@opennextjs/cloudflare';
import { verifySession } from '@/lib/auth';
import { getMCQByIdPublic } from '@/lib/services/mcq-service';
import { MCQPreview } from '@/components/mcq/mcq-preview';
import { Button } from '@/components/ui/button';
import { ArrowLeft } from 'lucide-react';

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function PreviewMCQPage({ params }: PageProps) {
  const cookieStore = await cookies();
  const sessionCookie = cookieStore.get('session')?.value;
  if (!sessionCookie) redirect('/login');

  const { env } = await getCloudflareContext();
  const session = await verifySession(sessionCookie, env.SESSION_SECRET);
  if (!session) redirect('/login');

  const { id } = await params;
  const mcq = await getMCQByIdPublic(env.DB, id);
  if (!mcq) notFound();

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
        <MCQPreview mcq={mcq} />
      </div>
    </div>
  );
}
