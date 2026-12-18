import { Router } from 'express';
import {
	createHospital,
	editHospital,
	getAllHospitals,
	getHospitalById,
	getHospitalInventory,
	adjustHospitalInventory,
} from '../controllers/hospital.controller.js';
import {
	admin,
	auth,
	ownHospital,
	staff,
} from '../middlewares/auth.middleware.js';

/////////////
const router: Router = Router();

/////////////
router.get('/', getAllHospitals);
router.get('/:id', auth, getHospitalById);
router.get('/:id/inventory', auth, staff, getHospitalInventory);
// TODO(todo.md S2): creating a hospital is cross-hospital by nature; any
// hospital admin can do it today. Decide who should (a platform-level role?).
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
	ownHospital(),
	editHospital,
);
router.post(
	'/:id/inventory/adjust', //
	auth,
	admin,
	ownHospital(),
	adjustHospitalInventory,
);

/////////////
export default router;
