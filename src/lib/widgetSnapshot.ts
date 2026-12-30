import { readJson, writeJson } from './storage';
import type { Note, Todo } from '../types';

const WIDGET_SNAPSHOT_KEY = '@ts_widget_snapshot_v1';

export interface WidgetSnapshot {
  spaceName: string;
  pinnedNotes: { id: string; title: string; emoji?: string }[];
  dueTodayTodos: { id: string; title: string; dueTime?: string; priority: string }[];
  updatedAt: string;
}

export async function saveWidgetSnapshot(
  spaceName: string,
  notes: Note[],
  todos: Todo[]
): Promise<void> {
  const d = new Date();
  const todayIso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate()
  ).padStart(2, '0')}`;

  const snapshot: WidgetSnapshot = {
    spaceName,
    pinnedNotes: notes
      .filter((n) => n.isPinned)
      .slice(0, 3)
      .map((n) => ({ id: n.id, title: n.title, emoji: n.emoji })),
    dueTodayTodos: todos
      .filter((t) => !t.completed && t.dueDate?.slice(0, 10) === todayIso)
      .slice(0, 4)
      .map((t) => ({
        id: t.id,
        title: t.title,
        dueTime: t.dueTime,
        priority: t.priority,
      })),
    updatedAt: new Date().toISOString(),
  };

  await writeJson(WIDGET_SNAPSHOT_KEY, snapshot);
}

export async function readWidgetSnapshot(): Promise<WidgetSnapshot | null> {
  return readJson<WidgetSnapshot | null>(WIDGET_SNAPSHOT_KEY, null);
}
