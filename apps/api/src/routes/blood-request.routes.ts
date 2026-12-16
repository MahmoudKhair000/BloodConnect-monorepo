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

// Requests carry patient names, so reading them requires a signed-in account.
router.get('/', auth, getAllRequests);

router.get('/:id', auth, getRequest);

router.post('/new', auth, createRequest);

router.post('/:id/accept', auth, acceptRequest);

router.patch('/edit/:id', auth, editRequest);

router.patch('/:id/:status', auth, updateRequestStatus);

export default router;
