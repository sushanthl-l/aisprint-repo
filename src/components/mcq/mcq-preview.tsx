'use client';

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { CheckCircle2, XCircle, RotateCcw } from 'lucide-react';
import type { MCQWithChoices } from '@/lib/services/mcq-service';

interface MCQPreviewProps {
  mcq: MCQWithChoices;
}

type AttemptResult = { isCorrect: boolean; selectedChoiceId: string } | null;

export function MCQPreview({ mcq }: MCQPreviewProps) {
  const [selectedChoiceId, setSelectedChoiceId] = useState<string | null>(null);
  const [result, setResult] = useState<AttemptResult>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit() {
    if (!selectedChoiceId) return;
    setIsSubmitting(true);

    try {
      const response = await fetch(`/api/mcqs/${mcq.id}/attempts`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ selectedChoiceId }),
      });

      if (response.ok) {
        const data = await response.json() as { attempt: { is_correct: number } };
        setResult({ isCorrect: data.attempt.is_correct === 1, selectedChoiceId });
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  function handleRetry() {
    setSelectedChoiceId(null);
    setResult(null);
  }

  return (
    <Card className="w-full">
      <CardHeader>
        <div className="flex items-start justify-between gap-2">
          <div>
            <CardTitle className="text-xl">{mcq.title}</CardTitle>
            {mcq.description && (
              <CardDescription className="mt-1">{mcq.description}</CardDescription>
            )}
          </div>
          <Badge variant="outline">Preview</Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="p-4 bg-muted rounded-lg">
          <p className="font-medium text-base">{mcq.question}</p>
        </div>

        <div className="space-y-3">
          {mcq.choices.map((choice) => {
            const isSelected = selectedChoiceId === choice.id;
            const isAnswered = result !== null;
            const isThisCorrect = choice.is_correct === 1;
            const wasSelected = result?.selectedChoiceId === choice.id;

            let variant: 'outline' | 'default' | 'secondary' = 'outline';
            let extra = '';

            if (isAnswered) {
              if (isThisCorrect) {
                extra = 'border-green-500 bg-green-50 text-green-800 dark:bg-green-950 dark:text-green-200';
              } else if (wasSelected && !isThisCorrect) {
                extra = 'border-red-500 bg-red-50 text-red-800 dark:bg-red-950 dark:text-red-200';
              }
            } else if (isSelected) {
              variant = 'default';
            }

            return (
              <button
                key={choice.id}
                disabled={isAnswered}
                onClick={() => !isAnswered && setSelectedChoiceId(choice.id)}
                className={`w-full text-left p-3 rounded-md border transition-all flex items-center justify-between gap-3 ${
                  isAnswered ? 'cursor-default' : 'cursor-pointer hover:bg-muted'
                } ${variant === 'default' ? 'border-primary bg-primary text-primary-foreground' : 'border-border'} ${extra}`}
              >
                <span>{choice.choice_text}</span>
                {isAnswered && isThisCorrect && <CheckCircle2 className="h-5 w-5 text-green-600 shrink-0" />}
                {isAnswered && wasSelected && !isThisCorrect && <XCircle className="h-5 w-5 text-red-600 shrink-0" />}
              </button>
            );
          })}
        </div>

        {result ? (
          <div className={`p-4 rounded-lg flex items-center gap-3 ${
            result.isCorrect
              ? 'bg-green-50 text-green-800 border border-green-200 dark:bg-green-950 dark:text-green-200'
              : 'bg-red-50 text-red-800 border border-red-200 dark:bg-red-950 dark:text-red-200'
          }`}>
            {result.isCorrect ? (
              <><CheckCircle2 className="h-5 w-5 shrink-0" /><span className="font-medium">Correct! Well done.</span></>
            ) : (
              <><XCircle className="h-5 w-5 shrink-0" /><span className="font-medium">Incorrect. The correct answer is highlighted in green.</span></>
            )}
          </div>
        ) : (
          <Button onClick={handleSubmit} disabled={!selectedChoiceId || isSubmitting} className="w-full">
            {isSubmitting ? 'Submitting...' : 'Submit Answer'}
          </Button>
        )}

        {result && (
          <Button variant="outline" onClick={handleRetry} className="w-full">
            <RotateCcw className="h-4 w-4 mr-2" /> Try Again
          </Button>
        )}
      </CardContent>
    </Card>
  );
}
