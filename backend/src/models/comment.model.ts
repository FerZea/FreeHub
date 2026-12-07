import { Schema, model } from 'mongoose';

const commentSchema = new Schema(
  {
    text: { type: String, required: true, trim: true },
    resourceId: { type: Schema.Types.ObjectId, ref: 'Resource', required: true },
    authorId: { type: Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true },
);

//timestamps es una marca de tiempo que indica cuándo se creó y actualizó un documento en la base de datos.

export const CommentModel = model('Comment', commentSchema, 'comments');
