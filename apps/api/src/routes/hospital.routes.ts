import { Router } from 'express';
import {
	createHospital,
	editHospital,
	getAllHospitals,
	getHospitalById,
	getHospitalInventory,
	adjustHospitalInventory,
} from '../controllers/hospital.controller.js';
import { admin, auth, staff } from '../middlewares/auth.middleware.js';

/////////////
const router: Router = Router();

/////////////
router.get('/', getAllHospitals);
router.get('/:id', auth, getHospitalById);
router.get('/:id/inventory', auth, staff, getHospitalInventory);
router.post(
	'/new', //
	auth,
	admin,
	createHospital,
);
router.post(
	'/edit/:id', //
	auth,
	admin,
	editHospital,
);
router.post(
	'/:id/inventory/adjust', //
	auth,
	admin,
	adjustHospitalInventory,
);

/////////////
export default router;
