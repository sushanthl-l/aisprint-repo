'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useTransition } from 'react';
import { Input } from '@/components/ui/input';
import { Search } from 'lucide-react';

interface MCQSearchProps {
  defaultValue?: string;
}

export function MCQSearch({ defaultValue = '' }: MCQSearchProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [, startTransition] = useTransition();

  function handleSearch(e: React.ChangeEvent<HTMLInputElement>) {
    const value = e.target.value;
    const params = new URLSearchParams(searchParams.toString());
    if (value) {
      params.set('search', value);
    } else {
      params.delete('search');
    }
    params.delete('page');
    startTransition(() => {
      router.push(`/mcqs?${params.toString()}`);
    });
  }

  return (
    <div className="relative max-w-sm">
      <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
      <Input
        placeholder="Search MCQs..."
        defaultValue={defaultValue}
        onChange={handleSearch}
        className="pl-9"
      />
    </div>
  );
}
