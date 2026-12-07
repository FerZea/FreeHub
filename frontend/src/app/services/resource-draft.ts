import { ResourceInput } from '../interfaces/resource.interface';

interface ResourceDraft {
  resourceId: string | null;
  values: ResourceInput;
}

function draftKey(userId: string): string {
  return `freehub-resource-draft:${userId}`;
}

export function readResourceDraft(userId: string): ResourceDraft | null {
  const saved = sessionStorage.getItem(draftKey(userId));
  if (!saved) return null;

  try {
    return JSON.parse(saved);
  } catch {
    sessionStorage.removeItem(draftKey(userId));
    return null;
  }
}

export function saveResourceDraft(userId: string, draft: ResourceDraft): void {
  sessionStorage.setItem(draftKey(userId), JSON.stringify(draft));
}

export function clearResourceDraft(userId: string, resourceId: string | null): void {
  if (readResourceDraft(userId)?.resourceId === resourceId) {
    sessionStorage.removeItem(draftKey(userId));
  }
}
