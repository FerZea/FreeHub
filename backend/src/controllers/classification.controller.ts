import { type Request, type Response } from 'express';
import mongoose from 'mongoose';
import {
  CategoryModel, ResourceTypeModel, TagModel, classificationKey,
} from '../models/classification.model.js';
import { ResourceModel } from '../models/resource.model.js';
import { lockReference } from '../database/content-transactions.js';
import { HttpError, readBody, readId, readText } from '../middlewares/http-error.js';

const classifications = {
  categories: { model: CategoryModel, resourceField: 'categoryId' },
  'resource-types': { model: ResourceTypeModel, resourceField: 'resourceTypeId' },
  tags: { model: TagModel, resourceField: 'tagIds' },
};

export type Classification = keyof typeof classifications;

function readName(req: Request) {
  const name = readText(readBody(req.body).name, 'name', 80);
  const nameKey = classificationKey(name);
  if (!nameKey) throw new HttpError(400, 'Enter a name.', 'name');
  return { name, nameKey };
}

export function listClassification(collection: Classification) {
  return async (_req: Request, res: Response): Promise<void> => {
    const items = await classifications[collection].model.find().select('name').sort({ nameKey: 1 });
    res.json({ data: items.map((item) => ({ id: item._id.toString(), name: item.name })) });
  };
}

export function createClassification(collection: Classification) {
  return async (req: Request, res: Response): Promise<void> => {
    const item = await classifications[collection].model.create(readName(req));
    res.status(201).json({ data: { id: item._id.toString(), name: item.name } });
  };
}

export function updateClassification(collection: Classification) {
  return async (req: Request<{ id: string }>, res: Response): Promise<void> => {
    const id = readId(req.params.id);
    const item = await classifications[collection].model.findByIdAndUpdate(
      id, readName(req), { returnDocument: 'after', runValidators: true },
    );
    if (!item) throw new HttpError(404, 'Classification not found.');
    res.json({ data: { id, name: item.name } });
  };
}

export function deleteClassification(collection: Classification) {
  const { model, resourceField } = classifications[collection];

  return async (req: Request<{ id: string }>, res: Response): Promise<void> => {
    const id = readId(req.params.id);

    await mongoose.connection.transaction(async (session) => {
      if (!(await lockReference(model.collection, id, session))) {
        throw new HttpError(404, 'Classification not found.');
      }
      if (await ResourceModel.exists({ [resourceField]: id }).session(session)) {
        throw new HttpError(409, 'This item is used by a resource.');
      }
      await model.deleteOne({ _id: id }).session(session);
    });

    res.json({ data: { id } });
  };
}
