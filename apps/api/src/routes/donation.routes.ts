import { Router } from 'express';
import {
	createDonation,
	editDonation,
	getAllDonations,
	getDonationById,
	updateDonationStatus,
} from '../controllers/donation.controller.js';
import { auth } from '../middlewares/auth.middleware.js';

const router: Router = Router();

router.use(auth);

router.get('/', getAllDonations);
router.get('/:id', getDonationById);
router.post('/new', createDonation);
router.post('/edit/:id', editDonation);
router.patch('/:id/status', updateDonationStatus);

export default router;
