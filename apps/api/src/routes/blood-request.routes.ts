import { Router } from 'express';
import {
	acceptRequest,
	createRequest,
	editRequest,
	getAllRequests,
	getRequest,
	updateRequestStatus,
} from '../controllers/blood-request.controller.js';
import { auth } from '../middlewares/auth.middleware.js';

const router: Router = Router();

router.get('/', getAllRequests);

router.get('/:id', getRequest);

router.post('/new', auth, createRequest);

router.post('/:id/accept', auth, acceptRequest);

router.patch('/edit/:id', auth, editRequest);

router.patch('/:id/:status', auth, updateRequestStatus);

export default router;
