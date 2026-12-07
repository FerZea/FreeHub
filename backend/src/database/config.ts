import mongoose from 'mongoose';
import { CategoryModel, ResourceTypeModel, TagModel } from '../models/classification.model.js';
import { CommentModel } from '../models/comment.model.js';
import { ResourceModel } from '../models/resource.model.js';
import { UserModel } from '../models/user.model.js';

export async function dbConnection(): Promise<void> {
  const uri = process.env.MONGODB_URI;

  if (!uri) {
    throw new Error('Configura MONGODB_URI en backend/.env');
  }

  await mongoose.connect(uri, { serverSelectionTimeoutMS: 3000 });
  await Promise.all([
    UserModel.init(), CategoryModel.init(), ResourceTypeModel.init(), TagModel.init(),
    ResourceModel.init(), CommentModel.init(),
  ]);
}
