import { Router } from 'express';
import {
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
router.get('/:id/inventory', auth, staff, ownHospital(), getHospitalInventory);
// BloodConnect runs for a single hospital: it is created by the seed
// (prisma/seed.ts), so there is no route to create hospitals (todo.md S12).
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
