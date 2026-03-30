import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import { getCloudflareContext } from '@opennextjs/cloudflare';
import { verifySession } from '@/lib/auth';
import { listMCQs } from '@/lib/services/mcq-service';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { DeleteDialog } from '@/components/mcq/delete-dialog';
import { LogoutButton } from '@/components/auth/logout-button';
import { Plus, Eye, Pencil, BookOpen } from 'lucide-react';
import { MCQSearch } from '@/components/mcq/mcq-search';

interface PageProps {
  searchParams: Promise<{ search?: string; page?: string }>;
}

export default async function MCQsPage({ searchParams }: PageProps) {
  const cookieStore = await cookies();
  const sessionCookie = cookieStore.get('session')?.value;
  if (!sessionCookie) redirect('/login');

  const { env } = await getCloudflareContext();
  const session = await verifySession(sessionCookie, env.SESSION_SECRET);
  if (!session) redirect('/login');

  const params = await searchParams;
  const search = params.search || '';
  const page = Math.max(1, parseInt(params.page || '1'));

  const { mcqs, total, totalPages } = await listMCQs(env.DB, session.userId, search, page, 10);

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b bg-card">
        <div className="max-w-6xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <BookOpen className="h-6 w-6 text-primary" />
            <h1 className="text-xl font-bold">QuizMaker</h1>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-sm text-muted-foreground hidden sm:block">
              {session.firstName} {session.lastName}
            </span>
            <LogoutButton />
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-8">
        {/* Page title + actions */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div>
            <h2 className="text-2xl font-bold">My MCQs</h2>
            <p className="text-muted-foreground text-sm">
              {total} question{total !== 1 ? 's' : ''} in your library
            </p>
          </div>
          <Link href="/mcqs/new">
            <Button>
              <Plus className="h-4 w-4 mr-2" /> Create MCQ
            </Button>
          </Link>
        </div>

        {/* Search */}
        <div className="mb-6">
          <MCQSearch defaultValue={search} />
        </div>

        {/* MCQ list */}
        {mcqs.length === 0 ? (
          <div className="text-center py-16 border rounded-lg bg-card">
            {search ? (
              <>
                <p className="text-lg font-medium mb-2">No results for &quot;{search}&quot;</p>
                <p className="text-muted-foreground text-sm">Try a different search term.</p>
              </>
            ) : (
              <>
                <BookOpen className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <p className="text-lg font-medium mb-2">No MCQs yet</p>
                <p className="text-muted-foreground text-sm mb-4">Create your first multiple choice question.</p>
                <Link href="/mcqs/new">
                  <Button><Plus className="h-4 w-4 mr-2" /> Create MCQ</Button>
                </Link>
              </>
            )}
          </div>
        ) : (
          <div className="space-y-3">
            {mcqs.map((mcq) => (
              <div key={mcq.id} className="border rounded-lg bg-card p-4 flex items-start justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="font-semibold truncate">{mcq.title}</h3>
                    <Badge variant="secondary" className="text-xs shrink-0">MCQ</Badge>
                  </div>
                  {mcq.description && (
                    <p className="text-sm text-muted-foreground mt-1 line-clamp-1">{mcq.description}</p>
                  )}
                  <p className="text-sm text-muted-foreground mt-1 line-clamp-2">{mcq.question}</p>
                  <p className="text-xs text-muted-foreground mt-2">
                    Created {new Date(mcq.created_at).toLocaleDateString()}
                  </p>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <Link href={`/mcqs/${mcq.id}/preview`}>
                    <Button variant="ghost" size="sm" title="Preview">
                      <Eye className="h-4 w-4" />
                    </Button>
                  </Link>
                  <Link href={`/mcqs/${mcq.id}/edit`}>
                    <Button variant="ghost" size="sm" title="Edit">
                      <Pencil className="h-4 w-4" />
                    </Button>
                  </Link>
                  <DeleteDialog mcqId={mcq.id} mcqTitle={mcq.title} />
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-center gap-2 mt-8">
            {page > 1 && (
              <Link href={`/mcqs?search=${search}&page=${page - 1}`}>
                <Button variant="outline" size="sm">Previous</Button>
              </Link>
            )}
            <span className="text-sm text-muted-foreground">
              Page {page} of {totalPages}
            </span>
            {page < totalPages && (
              <Link href={`/mcqs?search=${search}&page=${page + 1}`}>
                <Button variant="outline" size="sm">Next</Button>
              </Link>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
