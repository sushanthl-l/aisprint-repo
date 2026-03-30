import { cookies } from 'next/headers';
import { redirect, notFound } from 'next/navigation';
import Link from 'next/link';
import { getCloudflareContext } from '@opennextjs/cloudflare';
import { verifySession } from '@/lib/auth';
import { getMCQById } from '@/lib/services/mcq-service';
import { MCQForm } from '@/components/mcq/mcq-form';
import { Button } from '@/components/ui/button';
import { ArrowLeft } from 'lucide-react';

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function EditMCQPage({ params }: PageProps) {
  const cookieStore = await cookies();
  const sessionCookie = cookieStore.get('session')?.value;
  if (!sessionCookie) redirect('/login');

  const { env } = await getCloudflareContext();
  const session = await verifySession(sessionCookie, env.SESSION_SECRET);
  if (!session) redirect('/login');

  const { id } = await params;
  const mcq = await getMCQById(env.DB, id, session.userId);
  if (!mcq) notFound();

  const defaultValues = {
    title: mcq.title,
    description: mcq.description ?? '',
    question: mcq.question,
    choices: mcq.choices.map(c => ({
      choiceText: c.choice_text,
      isCorrect: c.is_correct === 1,
      orderIndex: c.order_index,
    })),
  };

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
        <MCQForm mode="edit" mcqId={id} defaultValues={defaultValues} />
      </div>
    </div>
  );
}
