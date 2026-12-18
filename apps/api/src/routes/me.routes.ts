import { Router } from 'express';
import { getMe } from '../controllers/me.controller.js';
import { auth } from '../middlewares/auth.middleware.js';

const router: Router = Router();

router.get('/', auth, getMe);

export default router;
