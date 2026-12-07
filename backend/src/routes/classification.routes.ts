import { Router } from 'express';
import {
  createClassification, deleteClassification, listClassification, updateClassification,
} from '../controllers/classification.controller.js';
import { requireAdmin, requireAuth } from '../middlewares/auth.middleware.js';

const router = Router();

for (const collection of ['categories', 'resource-types', 'tags'] as const) {
  router.get(`/${collection}`, listClassification(collection));
  router.post(`/${collection}`, requireAuth, requireAdmin, createClassification(collection));
  router.patch(`/${collection}/:id`, requireAuth, requireAdmin, updateClassification(collection));
  router.delete(`/${collection}/:id`, requireAuth, requireAdmin, deleteClassification(collection));
}

export default router;
