import { type RequestHandler, type Response } from 'express';
import { isObjectIdOrHexString } from 'mongoose';

import { UserModel, userProfile } from '../models/user.model.js';
import { verifyToken } from '../security/token.js';
import { HttpError } from './http-error.js';

export function sessionUser(res: Response): ReturnType<typeof userProfile> {
  return res.locals.user;
}

export const requireAuth: RequestHandler = async (req, res, next) => {
  const token = req.get('authorization')?.match(/^Bearer (\S+)$/i)?.[1];
  const userId = token && verifyToken(token);
  const user = userId && isObjectIdOrHexString(userId) ? await UserModel.findById(userId) : null;

  if (!user) throw new HttpError(401, 'Sign in to continue.');

  res.locals.user = userProfile(user);
  next();
};

export const requireAdmin: RequestHandler = (_req, res, next) => {
  if (sessionUser(res).role !== 'admin') {
    throw new HttpError(403, 'Administrator access is required.');
  }

  next();
};
