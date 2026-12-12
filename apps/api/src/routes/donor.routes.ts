import { Router } from 'express';
import {
	createDonor,
	getAllDonors,
	getDonorById,
	editDonor,
	loginDoner,
	updateDonorVerificationStatus,
} from '../controllers/donor.controller.js';
import { auth, owner, ownerOrAdmin } from '../middlewares/auth.middleware.js';

// Creating Router
const router: Router = Router();

// Getting routes
router.get('/', auth, getAllDonors);
router.get('/:id', auth, getDonorById);
// creating a new donor account
router.post('/new', createDonor);
// Logging in as donor
router.post('/login', loginDoner);
// Editing a donor account
router.post('/edit/:id', auth, owner, editDonor);
router.patch('/:id/verification-status', auth, updateDonorVerificationStatus);
// Deleting route
router.delete('/:id', ownerOrAdmin, editDonor);

// Exporting Router
export default router;
