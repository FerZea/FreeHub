import 'dotenv/config';
import mongoose, { Types } from 'mongoose';

import { dbConnection } from './config.js';
import {
  CategoryModel,
  ResourceTypeModel,
  TagModel,
  classificationKey,
} from '../models/classification.model.js';
import { ResourceModel } from '../models/resource.model.js';
import { UserModel } from '../models/user.model.js';
import { hashPassword } from '../security/password.js';

const samples = [
  {
    id: '000000000000000000000001',
    title: 'MDN Web Docs',
    url: 'https://developer.mozilla.org/en-US/',
    description: 'HTML, CSS and JavaScript documentation with examples.',
    category: 'Development',
    type: 'Documentation',
    tags: ['Web', 'Tutorials'],
    date: '2026-10-19',
  },
  {
    id: '000000000000000000000002',
    title: 'Excalidraw',
    url: 'https://excalidraw.com/',
    description: 'A tool for drawing diagrams and organizing ideas.',
    category: 'Design',
    type: 'Tool',
    tags: ['Open source'],
    date: '2026-10-18',
  },
  {
    id: '000000000000000000000003',
    title: 'freeCodeCamp',
    url: 'https://www.freecodecamp.org/',
    description: 'Courses and exercises to practice programming and web development.',
    category: 'Learning',
    type: 'Course',
    tags: ['Tutorials', 'Web'],
    date: '2026-10-17',
  },
];

async function seed(): Promise<void> {
  const password = process.env.DEMO_PASSWORD;

  if (!password?.trim()) {
    throw new Error('Configura DEMO_PASSWORD en backend/.env para cargar los ejemplos.');
  }

  await dbConnection();

  const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD;
  if (adminEmail || adminPassword) {
    if (!adminEmail || !adminPassword || adminPassword.length < 8) {
      throw new Error('Configura ADMIN_EMAIL y ADMIN_PASSWORD con al menos 8 caracteres.');
    }

    const admin = await UserModel.findOneAndUpdate(
      { email: adminEmail },
      {
        $setOnInsert: {
          name: 'FreeHub admin',
          email: adminEmail,
          passwordHash: await hashPassword(adminPassword),
          role: 'admin',
        },
      },
      { upsert: true, returnDocument: 'after' },
    );
    if (admin.role !== 'admin') throw new Error('El correo de administrador pertenece a otra cuenta.');
  }

  const email = 'demo@freehub.example';
  const author = await UserModel.findOneAndUpdate(
    { email },
    { $setOnInsert: { email, name: 'Demo user', passwordHash: await hashPassword(password) } },
    { upsert: true, returnDocument: 'after' },
  );

  const classificationModels = {
    category: CategoryModel,
    type: ResourceTypeModel,
    tag: TagModel,
  };

  async function getClassification(kind: keyof typeof classificationModels, name: string) {
    const nameKey = classificationKey(name);
    return classificationModels[kind].findOneAndUpdate(
      { nameKey },
      { $setOnInsert: { name, nameKey } },
      { upsert: true, returnDocument: 'after' },
    );
  }

  for (const sample of samples) {
    const category = await getClassification('category', sample.category);
    const resourceType = await getClassification('type', sample.type);
    const tags = await Promise.all(sample.tags.map((name) => getClassification('tag', name)));
    const _id = new Types.ObjectId(sample.id);
    const date = new Date(sample.date);

    await ResourceModel.updateOne(
      { _id },
      {
        $setOnInsert: {
          title: sample.title,
          url: sample.url,
          description: sample.description,
          categoryId: category._id,
          resourceTypeId: resourceType._id,
          tagIds: tags.map((tag) => tag._id),
          authorId: author._id,
          createdAt: date,
          updatedAt: date,
        },
      },
      { upsert: true, timestamps: false, runValidators: true },
    );
  }

  console.log('Datos de ejemplo disponibles en MongoDB.');
}

try {
  await seed();
} catch (error) {
  console.error('No se pudieron cargar los ejemplos.', error);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
