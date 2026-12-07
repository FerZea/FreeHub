import { type Request, type Response } from 'express';
import mongoose, { type ClientSession, type Types } from 'mongoose';

import { ResourceModel } from '../models/resource.model.js';
import { CategoryModel, ResourceTypeModel, TagModel } from '../models/classification.model.js';
import { UserModel } from '../models/user.model.js';
import { CommentModel } from '../models/comment.model.js';
import { lockReference } from '../database/content-transactions.js';
import { sessionUser } from '../middlewares/auth.middleware.js';
import { HttpError, readId } from '../middlewares/http-error.js';
import { readResourceInput, type ResourceInput } from './resource-input.js';

type NamedDocument = { _id: Types.ObjectId; name: string };

interface ResourceReferences {
  categoryId: NamedDocument | null;
  resourceTypeId: NamedDocument | null;
  authorId: NamedDocument | null;
  tagIds: NamedDocument[];
}

const references = ['categoryId', 'resourceTypeId', 'authorId', 'tagIds'].map((path) => ({
  path,
  select: 'name',
}));

async function findResources(id?: string) {
  const query = ResourceModel.find(id ? { _id: id } : {})
    .populate<ResourceReferences>(references)
    .sort({ createdAt: -1, _id: -1 });

  if (id) query.limit(1);

  return query;
}

type PopulatedResource = Awaited<ReturnType<typeof findResources>>[number];

function namedItem(document: NamedDocument) {
  return { id: document._id.toString(), name: document.name };
}

function toResource(resource: PopulatedResource) {
  if (!resource.categoryId || !resource.resourceTypeId) {
    throw new Error('La publicación tiene una categoría o un tipo inválido.');
  }

  return {
    id: resource._id.toString(),
    title: resource.title,
    url: resource.url,
    description: resource.description || null,
    imageUrl: resource.imageUrl || null,
    createdAt: resource.createdAt.toISOString(),
    category: namedItem(resource.categoryId),
    resourceType: namedItem(resource.resourceTypeId),
    tags: resource.tagIds.map(namedItem),
    author: resource.authorId ? namedItem(resource.authorId) : null,
  };
}

export async function getResources(_req: Request, res: Response): Promise<void> {
  const resources = await findResources();
  res.json({ data: resources.map(toResource) });
}

async function loadResource(id: string) {
  const [resource] = await findResources(id);
  if (!resource) throw new HttpError(404, 'Resource not found.');
  return toResource(resource);
}

export async function getResource(req: Request<{ id: string }>, res: Response): Promise<void> {
  res.json({ data: await loadResource(readId(req.params.id)) });
}

async function checkClassifications(changes: Partial<ResourceInput>, session: ClientSession): Promise<void> {
  if (changes.categoryId && !(await lockReference(CategoryModel.collection, changes.categoryId, session))) {
    throw new HttpError(400, 'Choose a category that is still available.', 'categoryId');
  }
  if (changes.resourceTypeId && !(await lockReference(ResourceTypeModel.collection, changes.resourceTypeId, session))) {
    throw new HttpError(400, 'Choose a resource type that is still available.', 'resourceTypeId');
  }
  for (const tagId of changes.tagIds ?? []) {
    if (!(await lockReference(TagModel.collection, tagId, session))) {
      throw new HttpError(400, 'One of these tags is no longer available.', 'tagIds');
    }
  }
}

async function editableResource(id: string, res: Response, session: ClientSession) {
  const resource = await ResourceModel.findById(id).session(session);
  if (!resource) throw new HttpError(404, 'Resource not found.');

  const user = sessionUser(res);
  if (user.role !== 'admin' && resource.authorId?.toString() !== user.id) {
    throw new HttpError(403, 'You can only change your own resources.');
  }
  return resource;
}

export async function createResource(req: Request, res: Response): Promise<void> {
  const input = readResourceInput(req.body);
  const authorId = sessionUser(res).id;

  const id = await mongoose.connection.transaction(async (session) => {
    if (!(await lockReference(UserModel.collection, authorId, session))) {
      throw new HttpError(401, 'Sign in to continue.');
    }
    await checkClassifications(input, session);
    const [resource] = await ResourceModel.create([{ ...input, authorId }], { session });
    return resource._id.toString();
  });

  res.status(201).json({ data: await loadResource(id) });
}

export async function updateResource(req: Request<{ id: string }>, res: Response): Promise<void> {
  const id = readId(req.params.id);
  const changes = req.method === 'PUT'
    ? readResourceInput(req.body)
    : readResourceInput(req.body, true);

  await mongoose.connection.transaction(async (session) => {
    const resource = await editableResource(id, res, session);
    await checkClassifications(changes, session);
    resource.set(changes);
    await resource.save({ session });
  });

  res.json({ data: await loadResource(id) });
}

export async function deleteResource(req: Request<{ id: string }>, res: Response): Promise<void> {
  const id = readId(req.params.id);

  await mongoose.connection.transaction(async (session) => {
    await editableResource(id, res, session);
    if (!(await lockReference(ResourceModel.collection, id, session))) {
      throw new HttpError(404, 'Resource not found.');
    }
    await CommentModel.deleteMany({ resourceId: id }).session(session);
    await ResourceModel.deleteOne({ _id: id }).session(session);
  });

  res.json({ data: { id } });
}
