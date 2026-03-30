import type { D1Database } from '@cloudflare/workers-types';
import { executeQuery, executeQueryFirst, executeMutation, generateId } from '@/lib/d1-client';

export interface MCQ {
  id: string;
  title: string;
  description: string | null;
  question: string;
  created_by: string;
  created_at: number;
  updated_at: number;
}

export interface Choice {
  id: string;
  mcq_id: string;
  choice_text: string;
  is_correct: number;
  order_index: number;
}

export interface MCQWithChoices extends MCQ {
  choices: Choice[];
}

export interface Attempt {
  id: string;
  mcq_id: string;
  user_id: string;
  selected_choice_id: string;
  is_correct: number;
  attempted_at: number;
}

export interface CreateMCQInput {
  title: string;
  description?: string;
  question: string;
  choices: { choiceText: string; isCorrect: boolean; orderIndex: number }[];
}

export interface UpdateMCQInput {
  title: string;
  description?: string;
  question: string;
  choices: { id?: string; choiceText: string; isCorrect: boolean; orderIndex: number }[];
}

export async function createMCQ(
  db: D1Database,
  userId: string,
  input: CreateMCQInput
): Promise<MCQWithChoices> {
  const { title, description, question, choices } = input;

  if (!title?.trim() || !question?.trim()) {
    throw new Error('Title and question are required');
  }
  if (choices.length < 2 || choices.length > 6) {
    throw new Error('MCQ must have between 2 and 6 choices');
  }
  const correctCount = choices.filter(c => c.isCorrect).length;
  if (correctCount !== 1) {
    throw new Error('Exactly one choice must be marked as correct');
  }

  const mcqId = generateId();
  const now = Date.now();

  await executeMutation(db,
    'INSERT INTO mcqs (id, title, description, question, created_by, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
    [mcqId, title.trim(), description?.trim() || null, question.trim(), userId, now, now]
  );

  const createdChoices: Choice[] = [];
  for (const choice of choices) {
    const choiceId = generateId();
    await executeMutation(db,
      'INSERT INTO choices (id, mcq_id, choice_text, is_correct, order_index) VALUES (?, ?, ?, ?, ?)',
      [choiceId, mcqId, choice.choiceText.trim(), choice.isCorrect ? 1 : 0, choice.orderIndex]
    );
    createdChoices.push({
      id: choiceId,
      mcq_id: mcqId,
      choice_text: choice.choiceText.trim(),
      is_correct: choice.isCorrect ? 1 : 0,
      order_index: choice.orderIndex,
    });
  }

  return {
    id: mcqId,
    title: title.trim(),
    description: description?.trim() || null,
    question: question.trim(),
    created_by: userId,
    created_at: now,
    updated_at: now,
    choices: createdChoices,
  };
}

export async function getMCQById(
  db: D1Database,
  mcqId: string,
  userId: string
): Promise<MCQWithChoices | null> {
  const mcq = await executeQueryFirst<MCQ>(db,
    'SELECT * FROM mcqs WHERE id = ? AND created_by = ?',
    [mcqId, userId]
  );
  if (!mcq) return null;

  const choices = await executeQuery<Choice>(db,
    'SELECT * FROM choices WHERE mcq_id = ? ORDER BY order_index ASC',
    [mcqId]
  );

  return { ...mcq, choices };
}

export async function getMCQByIdPublic(
  db: D1Database,
  mcqId: string
): Promise<MCQWithChoices | null> {
  const mcq = await executeQueryFirst<MCQ>(db,
    'SELECT * FROM mcqs WHERE id = ?',
    [mcqId]
  );
  if (!mcq) return null;

  const choices = await executeQuery<Choice>(db,
    'SELECT * FROM choices WHERE mcq_id = ? ORDER BY order_index ASC',
    [mcqId]
  );

  return { ...mcq, choices };
}

export async function listMCQs(
  db: D1Database,
  userId: string,
  search: string = '',
  page: number = 1,
  limit: number = 10
): Promise<{ mcqs: MCQ[]; total: number; page: number; totalPages: number }> {
  const offset = (page - 1) * limit;

  let mcqs: MCQ[];
  let totalResult: { count: number } | null;

  if (search.trim()) {
    const searchPattern = `%${search.trim()}%`;
    mcqs = await executeQuery<MCQ>(db,
      'SELECT * FROM mcqs WHERE created_by = ? AND (title LIKE ? OR question LIKE ?) ORDER BY created_at DESC LIMIT ? OFFSET ?',
      [userId, searchPattern, searchPattern, limit, offset]
    );
    totalResult = await executeQueryFirst<{ count: number }>(db,
      'SELECT COUNT(*) as count FROM mcqs WHERE created_by = ? AND (title LIKE ? OR question LIKE ?)',
      [userId, searchPattern, searchPattern]
    );
  } else {
    mcqs = await executeQuery<MCQ>(db,
      'SELECT * FROM mcqs WHERE created_by = ? ORDER BY created_at DESC LIMIT ? OFFSET ?',
      [userId, limit, offset]
    );
    totalResult = await executeQueryFirst<{ count: number }>(db,
      'SELECT COUNT(*) as count FROM mcqs WHERE created_by = ?',
      [userId]
    );
  }

  const total = totalResult?.count ?? 0;
  return { mcqs, total, page, totalPages: Math.ceil(total / limit) };
}

export async function updateMCQ(
  db: D1Database,
  mcqId: string,
  userId: string,
  input: UpdateMCQInput
): Promise<MCQWithChoices> {
  const existing = await executeQueryFirst<MCQ>(db,
    'SELECT * FROM mcqs WHERE id = ?',
    [mcqId]
  );
  if (!existing) throw new Error('MCQ not found');
  if (existing.created_by !== userId) throw new Error('Forbidden');

  const { title, description, question, choices } = input;

  if (!title?.trim() || !question?.trim()) {
    throw new Error('Title and question are required');
  }
  if (choices.length < 2 || choices.length > 6) {
    throw new Error('MCQ must have between 2 and 6 choices');
  }
  const correctCount = choices.filter(c => c.isCorrect).length;
  if (correctCount !== 1) {
    throw new Error('Exactly one choice must be marked as correct');
  }

  const now = Date.now();
  await executeMutation(db,
    'UPDATE mcqs SET title = ?, description = ?, question = ?, updated_at = ? WHERE id = ?',
    [title.trim(), description?.trim() || null, question.trim(), now, mcqId]
  );

  // Replace all choices
  await executeMutation(db, 'DELETE FROM choices WHERE mcq_id = ?', [mcqId]);

  const updatedChoices: Choice[] = [];
  for (const choice of choices) {
    const choiceId = generateId();
    await executeMutation(db,
      'INSERT INTO choices (id, mcq_id, choice_text, is_correct, order_index) VALUES (?, ?, ?, ?, ?)',
      [choiceId, mcqId, choice.choiceText.trim(), choice.isCorrect ? 1 : 0, choice.orderIndex]
    );
    updatedChoices.push({
      id: choiceId,
      mcq_id: mcqId,
      choice_text: choice.choiceText.trim(),
      is_correct: choice.isCorrect ? 1 : 0,
      order_index: choice.orderIndex,
    });
  }

  return {
    ...existing,
    title: title.trim(),
    description: description?.trim() || null,
    question: question.trim(),
    updated_at: now,
    choices: updatedChoices,
  };
}

export async function deleteMCQ(
  db: D1Database,
  mcqId: string,
  userId: string
): Promise<void> {
  const existing = await executeQueryFirst<MCQ>(db,
    'SELECT * FROM mcqs WHERE id = ?',
    [mcqId]
  );
  if (!existing) throw new Error('MCQ not found');
  if (existing.created_by !== userId) throw new Error('Forbidden');

  await executeMutation(db, 'DELETE FROM mcqs WHERE id = ?', [mcqId]);
}

export async function recordAttempt(
  db: D1Database,
  mcqId: string,
  userId: string,
  selectedChoiceId: string
): Promise<Attempt> {
  const mcq = await executeQueryFirst<MCQ>(db,
    'SELECT * FROM mcqs WHERE id = ?',
    [mcqId]
  );
  if (!mcq) throw new Error('MCQ not found');

  const choice = await executeQueryFirst<Choice>(db,
    'SELECT * FROM choices WHERE id = ? AND mcq_id = ?',
    [selectedChoiceId, mcqId]
  );
  if (!choice) throw new Error('Invalid choice');

  const attemptId = generateId();
  const now = Date.now();
  const isCorrect = choice.is_correct === 1 ? 1 : 0;

  await executeMutation(db,
    'INSERT INTO attempts (id, mcq_id, user_id, selected_choice_id, is_correct, attempted_at) VALUES (?, ?, ?, ?, ?, ?)',
    [attemptId, mcqId, userId, selectedChoiceId, isCorrect, now]
  );

  return { id: attemptId, mcq_id: mcqId, user_id: userId, selected_choice_id: selectedChoiceId, is_correct: isCorrect, attempted_at: now };
}

export async function getAttempts(
  db: D1Database,
  mcqId: string,
  userId: string
): Promise<Attempt[]> {
  return executeQuery<Attempt>(db,
    'SELECT * FROM attempts WHERE mcq_id = ? AND user_id = ? ORDER BY attempted_at DESC',
    [mcqId, userId]
  );
}
