import { type Request, type Response } from 'express';
import mongoose from 'mongoose';

import { lockReference } from '../database/content-transactions.js';
import { HttpError, readBody, readId, readText } from '../middlewares/http-error.js';
import { CommentModel } from '../models/comment.model.js';
import { ResourceModel } from '../models/resource.model.js';
import { UserModel, userProfile } from '../models/user.model.js';
import { hashPassword } from '../security/password.js';
import { readEmail, readPassword } from './user-input.js';

type UserRole = 'user' | 'admin';

function readRole(value: unknown): UserRole {
  if (value !== 'user' && value !== 'admin') {
    throw new HttpError(400, 'Select a valid role.', 'role');
  }
  return value;
}

export async function getUsers(_req: Request, res: Response): Promise<void> {
  const users = await UserModel.find().sort({ name: 1, _id: 1 });
  res.json({ data: users.map(userProfile) });
}

export async function getUser(req: Request<{ id: string }>, res: Response): Promise<void> {
  const user = await UserModel.findById(readId(req.params.id));
  if (!user) throw new HttpError(404, 'User not found.');
  res.json({ data: userProfile(user) });
}

export async function createUser(req: Request, res: Response): Promise<void> {
  const body = readBody(req.body);
  const name = readText(body.name, 'name', 80, 3);
  const email = readEmail(body.email);
  const role = body.role === undefined ? 'user' : readRole(body.role);
  const passwordHash = await hashPassword(readPassword(body.password, 8));
  const user = await UserModel.create({ name, email, role, passwordHash });

  res.status(201).json({ data: userProfile(user) });
}

export async function updateUser(req: Request<{ id: string }>, res: Response): Promise<void> {
  const id = readId(req.params.id);
  const body = readBody(req.body);
  const changes: Partial<{ name: string; email: string; role: UserRole }> = {};

  if ('name' in body) changes.name = readText(body.name, 'name', 80, 3);
  if ('email' in body) changes.email = readEmail(body.email);
  if ('role' in body) changes.role = readRole(body.role);
  if (!Object.keys(changes).length) throw new HttpError(400, 'Send a field to update.');

  const user = await UserModel.findByIdAndUpdate(id, changes, {
    returnDocument: 'after',
    runValidators: true,
  });
  if (!user) throw new HttpError(404, 'User not found.');
  res.json({ data: userProfile(user) });
}

export async function deleteUser(req: Request<{ id: string }>, res: Response): Promise<void> {
  const id = readId(req.params.id);

  await mongoose.connection.transaction(async (session) => {
    if (!(await lockReference(UserModel.collection, id, session))) {
      throw new HttpError(404, 'User not found.');
    }

    const filter = { authorId: id };
    const changes = { $set: { authorId: null } };
    const options = { session, timestamps: false };

    await ResourceModel.updateMany(filter, changes, options);
    await CommentModel.updateMany(filter, changes, options);
    await UserModel.deleteOne({ _id: id }).session(session);
  });

  res.json({ data: { id } });
}
