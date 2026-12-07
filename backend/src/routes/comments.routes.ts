import { Router } from 'express';
import { deleteComment, updateComment } from '../controllers/comments.controller.js';
import { requireAuth } from '../middlewares/auth.middleware.js';

const router = Router();

//patch es como put pero solo actualiza los campos que se envían en la solicitud, mientras que put reemplaza todo el documento con los datos enviados.

router.patch('/:id', requireAuth, updateComment);
router.delete('/:id', requireAuth, deleteComment);

export default router;
