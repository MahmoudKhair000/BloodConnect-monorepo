import { Router } from 'express';
import {
	addStaffMember,
	editStaffMember,
	getAllStaff,
	getHospitalStaff,
	getStaffMember,
	loginStaffMember,
	updateStaffRole,
	updateStaffStatus,
} from '../controllers/staff.controller.js';
import {
	admin,
	auth,
	notSelf,
	ownHospital,
	sameHospitalStaff,
} from '../middlewares/auth.middleware.js';
import { signInLimiter } from '../middlewares/rate-limit.middleware.js';

const router: Router = Router();

router.get('/', auth, admin, getAllStaff);
router.get(
	'/hospital/:hid', //
	auth,
	admin,
	ownHospital('hid'),
	getHospitalStaff,
);
router.get(
	'/member/:id', //
	auth,
	admin,
	sameHospitalStaff,
	getStaffMember,
);

// The new staff member is created in the admin's own hospital (see controller).
router.post('/new', auth, admin, addStaffMember);
router.post('/login', signInLimiter, loginStaffMember);

router.post(
	'/edit/:id', //
	auth,
	admin,
	sameHospitalStaff,
	editStaffMember,
);

router.put(
	'/status/:action/:id', //
	auth,
	admin,
	sameHospitalStaff,
	notSelf,
	updateStaffStatus,
);

router.patch(
	'/role/admin/:id',
	(req, _res, next) => {
		req.params.role = 'admin';
		next();
	}, //
	auth,
	admin,
	sameHospitalStaff,
	notSelf,
	updateStaffRole,
);
router.patch(
	'/role/:role/:id', //
	auth,
	admin,
	sameHospitalStaff,
	notSelf,
	updateStaffRole,
);

export default router;
