import { Schema, model } from 'mongoose';

const classificationSchema = new Schema({
  name: { type: String, required: true, trim: true },
  nameKey: { type: String, required: true, unique: true },
});

export const CategoryModel = model('Category', classificationSchema, 'categories');
export const ResourceTypeModel = model('ResourceType', classificationSchema, 'resourceTypes');
export const TagModel = model('Tag', classificationSchema, 'tags');

export function classificationKey(name: string): string {
  return name.toLowerCase().replace(/[\s-]+/g, ' ').trim();
}
