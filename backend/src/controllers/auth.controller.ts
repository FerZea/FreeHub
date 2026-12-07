import { type Request, type Response } from 'express';

import { UserModel, userProfile } from '../models/user.model.js';
import { sessionUser } from '../middlewares/auth.middleware.js';
import { HttpError, readBody, readText } from '../middlewares/http-error.js';
import { hashPassword, verifyPassword } from '../security/password.js';
import { issueToken } from '../security/token.js';
import { readEmail, readPassword } from './user-input.js';

export async function register(req: Request, res: Response): Promise<void> {
  const body = readBody(req.body);
  const name = readText(body.name, 'name', 80, 3);
  const email = readEmail(body.email);
  const password = readPassword(body.password, 8);
  const user = await UserModel.create({ name, email, passwordHash: await hashPassword(password) });

  res.status(201).json({ data: userProfile(user) });
}

export async function login(req: Request, res: Response): Promise<void> {
  const body = readBody(req.body);
  const email = readEmail(body.email);
  const password = readPassword(body.password, 1);
  const user = await UserModel.findOne({ email }).select('+passwordHash');

  if (!user || !(await verifyPassword(password, user.passwordHash))) {
    throw new HttpError(401, 'Invalid email or password.');
  }

  const profile = userProfile(user);
  res.json({ data: { token: issueToken(profile.id), user: profile } });
}

export function me(_req: Request, res: Response): void {
  res.json({ data: sessionUser(res) });
}
