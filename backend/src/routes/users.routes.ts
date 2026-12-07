import { Router } from 'express';
import {
  createUser, deleteUser, getUser, getUsers, updateUser,
} from '../controllers/users.controller.js';
import { requireAdmin, requireAuth } from '../middlewares/auth.middleware.js';

const router = Router();

router.use(requireAuth, requireAdmin);
router.get('/', getUsers);
router.get('/:id', getUser);
router.post('/', createUser);
router.patch('/:id', updateUser);
router.delete('/:id', deleteUser);

export default router;
