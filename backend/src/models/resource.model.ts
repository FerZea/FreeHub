import { Schema, model } from 'mongoose';

// trim sirve para quitar los espacios en blanco.
const resourceSchema = new Schema(
  {
    title: { type: String, required: true, trim: true },
    url: { type: String, required: true, trim: true, match: /^https?:\/\//i },
    categoryId: { type: Schema.Types.ObjectId, ref: 'Category', required: true },
    resourceTypeId: { type: Schema.Types.ObjectId, ref: 'ResourceType', required: true },
    authorId: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    tagIds: [{ type: Schema.Types.ObjectId, ref: 'Tag' }],
    description: { type: String, trim: true, default: null },
    imageUrl: { type: String, trim: true, default: null, match: /^https?:\/\//i },
  },
  { timestamps: true },
);

export const ResourceModel = model('Resource', resourceSchema, 'resources');
