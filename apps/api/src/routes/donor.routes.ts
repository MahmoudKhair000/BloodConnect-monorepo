import { Router } from 'express';
import {
	createDonor,
	deactivateDonor,
	getAllDonors,
	getDonorById,
	editDonor,
	loginDoner,
	reactivateDonor,
	reactivateOwnDonorAccount,
	suspendDonor,
	updateDonorVerificationStatus,
} from '../controllers/donor.controller.js';
import {
	admin,
	auth,
	owner,
	selfOrStaff,
	staff,
} from '../middlewares/auth.middleware.js';
import {
	registrationLimiter,
	signInLimiter,
} from '../middlewares/rate-limit.middleware.js';

// Creating Router
const router: Router = Router();

// Getting routes
// Only staff can list donors; a donor can only read their own record.
router.get('/', auth, staff, getAllDonors);
router.get('/:id', auth, selfOrStaff, getDonorById);
// creating a new donor account
router.post('/new', registrationLimiter, createDonor);
// Logging in as donor
router.post('/login', signInLimiter, loginDoner);
// A donor who deactivated their account turns it back on (email + password)
router.post('/reactivate', signInLimiter, reactivateOwnDonorAccount);
// Editing a donor account
router.post('/edit/:id', auth, owner, editDonor);
router.patch(
	'/:id/verification-status',
	auth,
	staff,
	updateDonorVerificationStatus,
);
// Account status
// The donor deactivates their own account (cancels scheduled donations)
router.patch('/:id/deactivate', auth, owner, deactivateDonor);
// Staff reactivate a donor (lifting a suspension needs an admin)
router.patch('/:id/reactivate', auth, staff, reactivateDonor);
// Deleting route: donors are suspended, never hard-deleted (keeps donation history).
router.delete('/:id', auth, admin, suspendDonor);

// Exporting Router
export default router;
