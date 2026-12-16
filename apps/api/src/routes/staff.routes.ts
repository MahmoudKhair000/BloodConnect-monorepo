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
import { admin, auth } from '../middlewares/auth.middleware.js';

const router: Router = Router();

router.get('/', auth, admin, getAllStaff);
router.get(
	'/hospital/:hid', //
	auth,
	admin,
	getHospitalStaff,
);
router.get(
	'/member/:id', //
	auth,
	admin,
	getStaffMember,
);

router.post('/new', auth, admin, addStaffMember);
router.post('/login', loginStaffMember);

router.post(
	'/edit/:id', //
	auth,
	admin,
	editStaffMember,
);

router.put(
	'/status/:action/:id', //
	auth,
	admin,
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
	updateStaffRole,
);
router.patch(
	'/role/:role/:id', //
	auth,
	admin,
	updateStaffRole,
);

export default router;
