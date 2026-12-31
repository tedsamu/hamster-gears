import { LEVELS } from './levels';

const KEY = 'cog-progress';
const unlockAll = new URLSearchParams(location.search).has('unlock');

function load(): Set<string> {
  try {
    return new Set(JSON.parse(localStorage.getItem(KEY) ?? '[]') as string[]);
  } catch {
    return new Set();
  }
}

const done = load();

export const isDone = (id: string): boolean => done.has(id);

export function markDone(id: string): void {
  done.add(id);
  localStorage.setItem(KEY, JSON.stringify([...done]));
}

export function isUnlocked(index: number): boolean {
  return unlockAll || index === 0 || done.has(LEVELS[index - 1].id) || done.has(LEVELS[index].id);
}
