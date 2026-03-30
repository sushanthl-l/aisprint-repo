'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Plus, Trash2, CheckCircle2, Circle } from 'lucide-react';

const choiceSchema = z.object({
  choiceText: z.string().min(1, 'Choice text is required'),
  isCorrect: z.boolean(),
  orderIndex: z.number(),
});

const mcqSchema = z.object({
  title: z.string().min(1, 'Title is required'),
  description: z.string().optional(),
  question: z.string().min(1, 'Question is required'),
  choices: z
    .array(choiceSchema)
    .min(2, 'At least 2 choices required')
    .max(6, 'Maximum 6 choices allowed'),
}).refine(data => data.choices.filter(c => c.isCorrect).length === 1, {
  message: 'Exactly one choice must be marked as correct',
  path: ['choices'],
});

type MCQFormValues = z.infer<typeof mcqSchema>;

interface MCQFormProps {
  mode: 'create' | 'edit';
  mcqId?: string;
  defaultValues?: MCQFormValues;
}

export function MCQForm({ mode, mcqId, defaultValues }: MCQFormProps) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const form = useForm<MCQFormValues>({
    resolver: zodResolver(mcqSchema),
    defaultValues: defaultValues ?? {
      title: '',
      description: '',
      question: '',
      choices: [
        { choiceText: '', isCorrect: false, orderIndex: 0 },
        { choiceText: '', isCorrect: false, orderIndex: 1 },
      ],
    },
  });

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: 'choices',
  });

  function setCorrectChoice(index: number) {
    const choices = form.getValues('choices');
    choices.forEach((_, i) => {
      form.setValue(`choices.${i}.isCorrect`, i === index);
    });
  }

  async function onSubmit(values: MCQFormValues) {
    setIsLoading(true);
    setError(null);

    try {
      const url = mode === 'create' ? '/api/mcqs' : `/api/mcqs/${mcqId}`;
      const method = mode === 'create' ? 'POST' : 'PUT';

      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(values),
      });

      if (!response.ok) {
        const data = await response.json() as { error?: string };
        setError(data.error || 'Failed to save MCQ');
        setIsLoading(false);
        return;
      }

      router.push('/mcqs');
      router.refresh();
    } catch {
      setError('An unexpected error occurred');
      setIsLoading(false);
    }
  }

  return (
    <Card className="w-full max-w-2xl mx-auto">
      <CardHeader>
        <CardTitle>{mode === 'create' ? 'Create New MCQ' : 'Edit MCQ'}</CardTitle>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            {error && (
              <div className="p-3 text-sm text-destructive bg-destructive/10 rounded-md">
                {error}
              </div>
            )}

            <FormField
              control={form.control}
              name="title"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Title</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g. Photosynthesis Basics" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Description <span className="text-muted-foreground text-xs">(optional)</span></FormLabel>
                  <FormControl>
                    <Textarea placeholder="Brief description of this question..." rows={2} {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="question"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Question</FormLabel>
                  <FormControl>
                    <Textarea placeholder="Enter your question here..." rows={3} {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <FormLabel>Answer Choices <span className="text-muted-foreground text-xs">(2–6, click circle to mark correct)</span></FormLabel>
                {fields.length < 6 && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => append({ choiceText: '', isCorrect: false, orderIndex: fields.length })}
                  >
                    <Plus className="h-4 w-4 mr-1" /> Add Choice
                  </Button>
                )}
              </div>

              {fields.map((field, index) => (
                <div key={field.id} className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setCorrectChoice(index)}
                    className="shrink-0 text-muted-foreground hover:text-green-600 transition-colors"
                    title="Mark as correct"
                  >
                    {form.watch(`choices.${index}.isCorrect`) ? (
                      <CheckCircle2 className="h-5 w-5 text-green-600" />
                    ) : (
                      <Circle className="h-5 w-5" />
                    )}
                  </button>

                  <FormField
                    control={form.control}
                    name={`choices.${index}.choiceText`}
                    render={({ field: choiceField }) => (
                      <FormItem className="flex-1 mb-0">
                        <FormControl>
                          <Input placeholder={`Choice ${index + 1}`} {...choiceField} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  {fields.length > 2 && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => remove(index)}
                      className="shrink-0 text-muted-foreground hover:text-destructive"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              ))}

              {form.formState.errors.choices?.root && (
                <p className="text-sm text-destructive">{form.formState.errors.choices.root.message}</p>
              )}
              {typeof form.formState.errors.choices?.message === 'string' && (
                <p className="text-sm text-destructive">{form.formState.errors.choices.message}</p>
              )}
            </div>

            <div className="flex gap-3">
              <Button type="submit" disabled={isLoading}>
                {isLoading ? 'Saving...' : mode === 'create' ? 'Create MCQ' : 'Save Changes'}
              </Button>
              <Button type="button" variant="outline" onClick={() => router.push('/mcqs')}>
                Cancel
              </Button>
            </div>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}
