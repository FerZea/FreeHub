import { HttpError, readBody, readId, readText } from '../middlewares/http-error.js';

export interface ResourceInput {
  title: string;
  url: string;
  categoryId: string;
  resourceTypeId: string;
  tagIds: string[];
  description: string | null;
  imageUrl: string | null;
}

function readUrl(value: unknown, field: string): string {
  const text = readText(value, field, 2048);
  if (!/^https?:\/\//i.test(text) || !URL.canParse(text)) {
    throw new HttpError(400, 'Enter a valid HTTP or HTTPS URL.', field);
  }
  return text;
}

function optionalText(value: unknown, field: string): string | null {
  if (value == null || (typeof value === 'string' && !value.trim())) return null;
  return readText(value, field, 5000);
}

export function readResourceInput(value: unknown, partial: true): Partial<ResourceInput>;
export function readResourceInput(value: unknown, partial?: false): ResourceInput;
export function readResourceInput(value: unknown, partial = false): Partial<ResourceInput> {
  const body = readBody(value);
  const changes: Partial<ResourceInput> = {};

  if (!partial || 'title' in body) changes.title = readText(body.title, 'title', 160);
  if (!partial || 'url' in body) changes.url = readUrl(body.url, 'url');
  if (!partial || 'categoryId' in body) changes.categoryId = readId(body.categoryId, 'categoryId');
  if (!partial || 'resourceTypeId' in body) {
    changes.resourceTypeId = readId(body.resourceTypeId, 'resourceTypeId');
  }
  if (!partial || 'description' in body) {
    changes.description = optionalText(body.description, 'description');
  }
  if (!partial || 'imageUrl' in body) {
    const imageUrl = optionalText(body.imageUrl, 'imageUrl');
    changes.imageUrl = imageUrl && readUrl(imageUrl, 'imageUrl');
  }
  if (!partial || 'tagIds' in body) {
    const tagIds = body.tagIds === undefined ? [] : body.tagIds;
    if (!Array.isArray(tagIds) || tagIds.length > 100) {
      throw new HttpError(400, 'Select up to 100 tags.', 'tagIds');
    }
    changes.tagIds = [...new Set(tagIds.map((id) => readId(id, 'tagIds')))];
  }

  if (!Object.keys(changes).length) throw new HttpError(400, 'Send a field to update.');
  return changes;
}
