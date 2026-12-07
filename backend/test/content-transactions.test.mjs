import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { after, before, test } from 'node:test';
import mongoose from 'mongoose';

import { createComment } from '../dist/controllers/comments.controller.js';
import { createResource, deleteResource } from '../dist/controllers/resources.controller.js';
import { deleteUser } from '../dist/controllers/users.controller.js';
import { CategoryModel, ResourceTypeModel, TagModel } from '../dist/models/classification.model.js';
import { CommentModel } from '../dist/models/comment.model.js';
import { ResourceModel } from '../dist/models/resource.model.js';
import { UserModel, userProfile } from '../dist/models/user.model.js';
import { hashPassword } from '../dist/security/password.js';

const dbName = `freehub-test-${randomUUID().replaceAll('-', '')}`;
let categoryId;
let resourceTypeId;
let admin;
let passwordHash;

before(async () => {
  const uri = process.env.MONGODB_URI;
  assert.ok(uri, 'Configura MONGODB_URI para una réplica de desarrollo.');
  await mongoose.connect(uri, { dbName, serverSelectionTimeoutMS: 3000 });
  await Promise.all([
    CategoryModel.init(), ResourceTypeModel.init(), TagModel.init(),
    UserModel.init(), ResourceModel.init(), CommentModel.init(),
  ]);
  const category = await CategoryModel.create({ name: 'QA Design', nameKey: 'qa design' });
  const type = await ResourceTypeModel.create({ name: 'QA Tool', nameKey: 'qa tool' });
  categoryId = category.id;
  resourceTypeId = type.id;
  passwordHash = await hashPassword(randomUUID());
  admin = await createUser('admin');
});

after(async () => {
  try {
    if (mongoose.connection.db?.databaseName === dbName) await mongoose.connection.dropDatabase();
  } finally {
    await mongoose.disconnect();
  }
});

function createUser(role = 'user') {
  const email = `qa-${randomUUID()}@example.test`;
  return UserModel.create({ name: 'QA User', email, role, passwordHash });
}

function resourceInput() {
  return { title: 'QA Resource', url: 'https://example.test/resource', categoryId, resourceTypeId };
}

function responseFor(user) {
  return {
    locals: { user: userProfile(user) },
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.body = body;
    },
  };
}

test('la baja de cuenta revierte un fallo y conserva las referencias y fechas al completarse', async (t) => {
  const user = await createUser();
  const resource = await ResourceModel.create({ ...resourceInput(), authorId: user.id });
  const comment = await CommentModel.create({
    text: 'QA Original comment', authorId: user.id, resourceId: resource.id,
  });
  const originalResource = await ResourceModel.findById(resource.id).lean();
  const originalComment = await CommentModel.findById(comment.id).lean();
  const request = { params: { id: user.id } };

  const override = t.mock.method(UserModel, 'deleteOne', () => ({
    session() { throw new Error('QA: fallo antes de eliminar la cuenta'); },
  }));
  try {
    await assert.rejects(deleteUser(request, responseFor(admin)), /fallo antes de eliminar/);
  } finally {
    override.mock.restore();
  }
  assert.ok(await UserModel.exists({ _id: user.id }));
  assert.deepEqual(await ResourceModel.findById(resource.id).lean(), originalResource);
  assert.deepEqual(await CommentModel.findById(comment.id).lean(), originalComment);

  await deleteUser(request, responseFor(admin));
  assert.equal(await UserModel.exists({ _id: user.id }), null);
  assert.deepEqual(await ResourceModel.findById(resource.id).lean(), {
    ...originalResource, authorId: null,
  });
  assert.deepEqual(await CommentModel.findById(comment.id).lean(), {
    ...originalComment, authorId: null,
  });
});

test('el borrado de una publicación revierte si falla y borra solo sus comentarios', async (t) => {
  const resource = await ResourceModel.create({ ...resourceInput(), authorId: admin.id });
  const other = await ResourceModel.create({ ...resourceInput(), authorId: admin.id });
  const comment = await CommentModel.create({ text: 'QA Delete', resourceId: resource.id });
  const keep = await CommentModel.create({ text: 'QA Keep', resourceId: other.id });
  const request = { params: { id: resource.id } };

  const override = t.mock.method(ResourceModel, 'deleteOne', () => ({
    session() { throw new Error('QA: fallo antes de eliminar la publicación'); },
  }));
  try {
    await assert.rejects(deleteResource(request, responseFor(admin)), /fallo antes de eliminar/);
  } finally {
    override.mock.restore();
  }
  assert.ok(await ResourceModel.exists({ _id: resource.id }));
  assert.ok(await CommentModel.exists({ _id: comment.id }));

  await deleteResource(request, responseFor(admin));
  assert.equal(await ResourceModel.exists({ _id: resource.id }), null);
  assert.equal(await CommentModel.exists({ _id: comment.id }), null);
  assert.ok(await CommentModel.exists({ _id: keep.id }));
});

test('los registros simultáneos a la baja de una cuenta quedan sin autor o reciben 401', async () => {
  const user = await createUser();
  const other = await ResourceModel.create({ ...resourceInput(), authorId: admin.id });
  const resourceResponse = responseFor(user);
  const commentResponse = responseFor(user);

  const [publication, comment, deletion] = await Promise.allSettled([
    createResource({ body: resourceInput() }, resourceResponse),
    createComment({ params: { id: other.id }, body: { text: 'QA Concurrent' } }, commentResponse),
    deleteUser({ params: { id: user.id } }, responseFor(admin)),
  ]);

  assert.equal(deletion.status, 'fulfilled');
  assert.equal(await ResourceModel.exists({ authorId: user.id }), null);
  assert.equal(await CommentModel.exists({ authorId: user.id }), null);

  for (const [result, response, model] of [
    [publication, resourceResponse, ResourceModel],
    [comment, commentResponse, CommentModel],
  ]) {
    if (result.status === 'rejected') {
      assert.equal(result.reason.status, 401);
    } else {
      assert.equal(response.statusCode, 201);
      const saved = await model.findById(response.body.data.id);
      assert.ok(saved);
      assert.equal(saved.authorId, null);
    }
  }
});
