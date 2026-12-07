import { Router } from 'express';
import {
  createResource, deleteResource, getResource, getResources, updateResource,
} from '../controllers/resources.controller.js';
import { createComment, getComments } from '../controllers/comments.controller.js';
import { requireAuth } from '../middlewares/auth.middleware.js';

const router = Router();

router.get('/', getResources);
router.post('/', requireAuth, createResource);
router.get('/:id/comments', getComments);
router.post('/:id/comments', requireAuth, createComment);
router.get('/:id', getResource);
router.put('/:id', requireAuth, updateResource);
router.patch('/:id', requireAuth, updateResource);
router.delete('/:id', requireAuth, deleteResource);

export default router;
