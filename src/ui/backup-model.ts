import type { Progress } from '../core/progress';

/** Pure helpers for the Settings > Backup and restore section. */

/** A one-line summary of a progress object, shown before and after a restore so the learner can tell what they are replacing. */
export function describeProgress(p: Progress): string {
  const skills = Object.values(p.skills).filter((s) => s.answers > 0).length;
  const bosses = Object.keys(p.bosses).length;
  const lessons = Object.keys(p.read).length;
  const parts = [
    `${skills} skill${skills === 1 ? '' : 's'} practised`,
    `${p.streak.count}-day streak`,
    `${bosses} boss record${bosses === 1 ? '' : 's'}`,
    `${lessons} lesson${lessons === 1 ? '' : 's'} read`,
  ];
  return parts.join(', ');
}

const DAY = 24 * 60 * 60 * 1000;

/** "never", "today", "yesterday" or "N days ago"; also tells when a backup is getting old. */
export function backupAge(iso: string | null | undefined, now: Date): { text: string; stale: boolean } {
  if (!iso) return { text: 'never', stale: true };
  const t = Date.parse(iso);
  if (Number.isNaN(t)) return { text: 'never', stale: true };
  const days = Math.floor((now.getTime() - t) / DAY);
  if (days <= 0) return { text: 'today', stale: false };
  if (days === 1) return { text: 'yesterday', stale: false };
  return { text: `${days} days ago`, stale: days >= 14 };
}

export type BackupKind = 'progress' | 'portfolio';
const key = (k: BackupKind): string => `pixel-drills:last-backup:${k}`;
export const lastBackup = (k: BackupKind): string | null => { try { return localStorage.getItem(key(k)); } catch { return null; } };
export const markBackup = (k: BackupKind, now = new Date()): void => { try { localStorage.setItem(key(k), now.toISOString()); } catch { /* storage unavailable */ } };
