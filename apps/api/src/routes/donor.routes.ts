import { Router } from 'express';
import {
	createDonor,
	getAllDonors,
	getDonorById,
	editDonor,
	loginDoner,
	updateDonorVerificationStatus,
} from '../controllers/donor.controller.js';
import {
	admin,
	auth,
	owner,
	selfOrStaff,
	staff,
} from '../middlewares/auth.middleware.js';

// Creating Router
const router: Router = Router();

// Getting routes
// Only staff can list donors; a donor can only read their own record.
router.get('/', auth, staff, getAllDonors);
router.get('/:id', auth, selfOrStaff, getDonorById);
// creating a new donor account
router.post('/new', createDonor);
// Logging in as donor
router.post('/login', loginDoner);
// Editing a donor account
router.post('/edit/:id', auth, owner, editDonor);
router.patch(
	'/:id/verification-status',
	auth,
	staff,
	updateDonorVerificationStatus,
);
// Deleting route
// TODO: still wired to `editDonor`; needs a real delete/deactivate handler.
router.delete('/:id', auth, admin, editDonor);

// Exporting Router
export default router;
