import { type Request, type Response } from 'express';
import mongoose, { type Types } from 'mongoose';

import { CommentModel } from '../models/comment.model.js';
import { ResourceModel } from '../models/resource.model.js';
import { UserModel } from '../models/user.model.js';
import { lockReference } from '../database/content-transactions.js';
import { sessionUser } from '../middlewares/auth.middleware.js';
import { HttpError, readBody, readId, readText } from '../middlewares/http-error.js';

type CommentAuthor = { _id: Types.ObjectId; name: string } | null;

function commentData(comment: {
  _id: Types.ObjectId;
  resourceId: Types.ObjectId;
  text: string;
  createdAt: Date;
  authorId: CommentAuthor;
}) {
  const author = comment.authorId;
  return {
    id: comment._id.toString(),
    resourceId: comment.resourceId.toString(),
    text: comment.text,
    createdAt: comment.createdAt.toISOString(),
    author: author ? { id: author._id.toString(), name: author.name } : null,
  };
}

export async function getComments(req: Request<{ id: string }>, res: Response): Promise<void> {
  const resourceId = readId(req.params.id);
  if (!(await ResourceModel.exists({ _id: resourceId }))) {
    throw new HttpError(404, 'Resource not found.');
  }
  const comments = await CommentModel.find({ resourceId })
    .sort({ createdAt: 1, _id: 1 })
    .populate<{ authorId: CommentAuthor }>('authorId', 'name');
  res.json({ data: comments.map(commentData) });
}

export async function createComment(req: Request<{ id: string }>, res: Response): Promise<void> {
  const resourceId = readId(req.params.id);
  const text = readText(readBody(req.body).text, 'text', 2000);
  const author = sessionUser(res);

  const comment = await mongoose.connection.transaction(async (session) => {
    if (!(await lockReference(UserModel.collection, author.id, session))) {
      throw new HttpError(401, 'Sign in to continue.');
    }
    if (!(await lockReference(ResourceModel.collection, resourceId, session))) {
      throw new HttpError(404, 'Resource not found.');
    }
    const [created] = await CommentModel.create([{ resourceId, authorId: author.id, text }], { session });
    return created;
  });

  res.status(201).json({ data: commentData({
    ...comment.toObject(),
    authorId: { _id: new mongoose.Types.ObjectId(author.id), name: author.name },
  }) });
}

async function checkMissingComment(id: string): Promise<never> {
  if (await CommentModel.exists({ _id: id })) {
    throw new HttpError(403, 'You can only change your own comments.');
  }
  throw new HttpError(404, 'Comment not found.');
}

export async function updateComment(req: Request<{ id: string }>, res: Response): Promise<void> {
  const id = readId(req.params.id);
  const text = readText(readBody(req.body).text, 'text', 2000);
  const authorId = sessionUser(res).id;
  const comment = await CommentModel.findOneAndUpdate(
    { _id: id, authorId }, { text }, { returnDocument: 'after', runValidators: true },
  ).populate<{ authorId: CommentAuthor }>('authorId', 'name');

  if (!comment) return checkMissingComment(id);
  res.json({ data: commentData(comment) });
}

export async function deleteComment(req: Request<{ id: string }>, res: Response): Promise<void> {
  const id = readId(req.params.id);
  const user = sessionUser(res);
  const filter = user.role === 'admin' ? { _id: id } : { _id: id, authorId: user.id };
  const result = await CommentModel.deleteOne(filter);

  if (!result.deletedCount) return checkMissingComment(id);
  res.json({ data: { id } });
}
