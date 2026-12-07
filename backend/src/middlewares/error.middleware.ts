import { type ErrorRequestHandler } from 'express';
import { Error as MongooseError, mongo } from 'mongoose';
import { HttpError } from './http-error.js';

export const handleError: ErrorRequestHandler = (error, _req, res, next) => {
  if (res.headersSent) {
    next(error);
    return;
  }

  if (error instanceof HttpError) {
    res.status(error.status).json({ message: error.message, field: error.field });
    return;
  }

  if (error.type === 'entity.parse.failed') {
    res.status(400).json({ message: 'Invalid JSON.' });
    return;
  }

  if (error.type === 'entity.too.large') {
    res.status(413).json({ message: 'The request body is too large.' });
    return;
  }

  if (error instanceof mongo.MongoServerError && error.code === 11000) {
    const emailTaken = Boolean(error.keyPattern?.email);
    res.status(409).json({
      message: emailTaken ? 'This email is already registered.' : 'This name is already in use.',
      field: emailTaken ? 'email' : 'name',
    });
    return;
  }

  if (error instanceof MongooseError.ValidationError) {
    const field = Object.keys(error.errors)[0];
    res.status(400).json({ message: 'Invalid field value.', field });
    return;
  }

  console.error('Error al procesar la petición:', error);
  res.status(500).json({ message: 'The request could not be completed.' });
};
