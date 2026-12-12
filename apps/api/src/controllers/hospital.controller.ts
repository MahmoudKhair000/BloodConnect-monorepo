import type { Request, Response } from 'express';
import { prismaClient as prisma } from '../lib/prisma.js';

const bloodGroups = [
	'A_POSITIVE',
	'A_NEGATIVE',
	'B_POSITIVE',
	'B_NEGATIVE',
	'AB_POSITIVE',
	'AB_NEGATIVE',
	'O_POSITIVE',
	'O_NEGATIVE',
] as const;

const bloodComponents = [
	'WHOLE_BLOOD',
	'RED_CELLS',
	'PLATELETS',
	'PLASMA',
] as const;

type BloodGroup = (typeof bloodGroups)[number];
type BloodComponent = (typeof bloodComponents)[number];

const ensureHospitalInventory = async (hospitalId: string) => {
	const hospital = await prisma.hospital.findUnique({
		where: { id: hospitalId },
		select: { inventoryId: true },
	});
	if (!hospital) return null;
	const inventory = await prisma.hospitalInventory.findUnique({
		where: { id: hospital.inventoryId },
	});
	if (!inventory) {
		throw new Error('Hospital inventory is not initialized');
	}

	await prisma.inventoryStock.createMany({
		data: bloodGroups.flatMap((bloodGroup) =>
			bloodComponents.map((component) => ({
				inventoryId: inventory.id,
				bloodGroup,
				component,
				availableUnits: 0,
				reservedUnits: 0,
			})),
		),
		skipDuplicates: true,
	});

	return prisma.hospitalInventory.findUnique({
		where: { id: inventory.id },
		include: {
			stocks: {
				orderBy: [{ bloodGroup: 'asc' }, { component: 'asc' }],
			},
		},
	});
};

export const getAllHospitals = async (
	_req: Request,
	res: Response,
): Promise<void> => {
	// SERVER TRY/CATCH(500) BLOCK
	try {
		const hospitals = await prisma.hospital.findMany();
		if (!hospitals) {
			res.status(404).json({
				ok: false,
				message: 'Error retreiving hospitals!!',
			});
			return;
		}
		if (hospitals.length === 0) {
			res.status(404).json({
				ok: false,
				message: 'No hospitals were found!!',
			});
			return;
		}
		////////////////////
		res.status(200).json({
			ok: true,
			message: 'hospitals retreived successfully!!',
			data: hospitals,
		});
	} catch (err) {
		const errMsg =
			err instanceof Error ? err.message : 'Something went wrong in server!!';
		res.status(500).json({ ok: false, message: errMsg });
	}
};

export const getHospitalById = async (
	req: Request,
	res: Response,
): Promise<void> => {
	// REQUSET VARIABLES
	const { id } = req.params as { id: string };

	// NON-SERVER LOGIC, BEFORE ANY DB OPERATIONS
	if (!id) {
		res.status(404).json({
			ok: false,
			message: 'id was not found!!',
		});
		//////////////////////
		return;
	}

	// SERVER TRY/CATCH(500) BLOCK
	try {
		const hospital = await prisma.hospital.findUnique({ where: { id } });
		if (!hospital) {
			res.status(404).json({
				ok: true,
				message: `hospital ${(id as string).slice(0, 8)}.. could not be found`,
			});
			///////////////////
			return;
		}

		res.status(200).json({
			ok: true,
			message: `hospital ${(id as string).slice(0, 8)}.. retreived successfully!!`,
			data: hospital,
		});
	} catch (err) {
		const errMsg =
			err instanceof Error ? err.message : 'Something went wrong in server!!';
		res.status(500).json({ ok: false, message: errMsg });
	}
};

export const createHospital = async (
	req: Request,
	res: Response,
): Promise<void> => {
	// REQUSET VARIABLES
	const { name, city, contactPhone } = req.body as {
		name: string;
		city: string;
		contactPhone: string;
	};
	// NON-SERVER LOGIC, BEFORE ANY DB OPERATIONS
	if (!name || !city || !contactPhone) {
		res.status(402).json({
			ok: false,
			message: 'Make sure you entered the name, city, and contact phone',
		});
		return;
	}
	// SERVER TRY/CATCH(500) BLOCK
	try {
		// const dbQuery = await prisma
		const newHospital = await prisma.$transaction(async (tx) => {
			const inventory = await tx.hospitalInventory.create({ data: {} });
			const hospital = await tx.hospital.create({
				data: {
					name,
					city,
					contactPhone,
					inventoryId: inventory.id,
				},
			});
			await tx.inventoryStock.createMany({
				data: bloodGroups.flatMap((bloodGroup) =>
					bloodComponents.map((component) => ({
						inventoryId: inventory.id,
						bloodGroup,
						component,
					})),
				),
			});
			return hospital;
		});
		/////////////////
		if (!newHospital) {
			res.status(500).json({
				ok: false,
				message: 'Could not create hospital',
			});
			return;
		}
		/////////////////
		res.status(200).json({
			ok: true,
			message: 'Hospital created successfull!!',
			data: newHospital,
		});
	} catch (err) {
		const errMsg =
			err instanceof Error ? err.message : 'Something went wrong in server!!';
		res.status(500).json({ ok: false, message: errMsg });
	}
};

export const getHospitalInventory = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const id = req.params.id instanceof Array ? req.params.id[0] : req.params.id;
	if (!id) {
		res.status(400).json({ ok: false, message: 'Hospital id is required' });
		return;
	}

	try {
		const hospital = await prisma.hospital.findUnique({ where: { id } });
		if (!hospital) {
			res
				.status(404)
				.json({ ok: false, message: 'Hospital could not be found' });
			return;
		}

		const inventory = await ensureHospitalInventory(id);
		res.status(200).json({
			ok: true,
			message: 'Hospital inventory retrieved successfully',
			data: inventory,
		});
	} catch (err) {
		const errMsg =
			err instanceof Error ? err.message : 'Something went wrong in server';
		res.status(500).json({ ok: false, message: errMsg });
	}
};

export const adjustHospitalInventory = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const id =
		req.params.id instanceof Array //
			? req.params.id[0]
			: req.params.id;
	///////////
	const {
		bloodGroup, //
		component,
		operation,
		units,
	} = req.body as {
		/* * */
		bloodGroup: BloodGroup;
		component: BloodComponent;
		units: number;
		operation: 'ADD' | 'REMOVE' | 'RESERVE' | 'RELEASE';
	};
	///////////
	if (
		!id
		|| !bloodGroups.includes(bloodGroup)
		|| !bloodComponents.includes(component)
		|| !Number.isInteger(units)
		|| units <= 0
		|| !['ADD', 'REMOVE', 'RESERVE', 'RELEASE'].includes(operation)
	) {
		res.status(400).json({
			ok: false,
			message:
				'Provide a valid bloodGroup, component, positive integer units, and operation',
		});
		return;
	}
	///////////
	try {
		const inventory = await ensureHospitalInventory(id);
		if (!inventory) {
			res
				.status(404)
				.json({ ok: false, message: 'Hospital inventory not found' });
			return;
		}
		/////////
		const stock = await prisma.inventoryStock.findUnique({
			where: {
				inventoryId_bloodGroup_component: {
					inventoryId: inventory.id,
					bloodGroup,
					component,
				},
			},
		});
		if (!stock) {
			res.status(404).json({ ok: false, message: 'Inventory stock not found' });
			return;
		}
		/////////
		let availableUnits = stock.availableUnits;
		let reservedUnits = stock.reservedUnits;
		/////////
		switch (operation) {
			case 'ADD':
				availableUnits += units;
				break;
			case 'REMOVE':
				if (units > availableUnits) {
					res.status(409).json({
						ok: false,
						message: 'Insufficient available units',
					});
					return;
				}
				availableUnits -= units;
				break;
			case 'RESERVE':
				if (units > availableUnits) {
					res.status(409).json({
						ok: false,
						message: 'Insufficient available units',
					});
					return;
				}
				availableUnits -= units;
				reservedUnits += units;
				break;
			case 'RELEASE':
				if (units > reservedUnits) {
					res.status(409).json({
						ok: false,
						message: 'Insufficient reserved units',
					});
					return;
				}
				reservedUnits -= units;
				availableUnits += units;
				break;
			default:
				break;
		}
		/////////
		const updated = await prisma.inventoryStock.update({
			where: { id: stock.id },
			data: { availableUnits, reservedUnits },
		});
		/////////
		res.status(200).json({
			ok: true,
			message: 'Hospital inventory adjusted successfully',
			data: updated,
		});
		/////////
	} catch (err) {
		const errMsg =
			err instanceof Error //
				? err.message
				: 'Something went wrong in server';
		/////////
		res.status(500).json({ ok: false, message: errMsg });
	}
};

export const editHospital = async (
	req: Request,
	res: Response,
): Promise<void> => {
	// REQUSET VARIABLES
	const { id } = req.params;
	// const { id } = req.params as { id: string };
	const body = req.body as {
		name?: unknown;
		city?: unknown;
		contactPhone?: unknown;
	};

	// NON-SERVER LOGIC, BEFORE ANY DB OPERATIONS
	if (!id || typeof id !== 'string') {
		res.status(400).json({
			ok: false,
			message: 'Request param missing!!',
		});
		return;
	}
	if (!body || typeof body !== 'object' || Array.isArray(body)) {
		res.status(400).json({
			ok: false,
			message: 'A JSON object body is required',
		});
		return;
	}

	const update: { name?: string; city?: string; contactPhone?: string } = {};
	for (const field of ['name', 'city', 'contactPhone'] as const) {
		if (!Object.hasOwn(body, field)) continue;
		const value = body[field];
		if (typeof value !== 'string' || value.trim().length === 0) {
			res.status(400).json({
				ok: false,
				message: `${field} must be a non-empty string`,
			});
			return;
		}
		update[field] = value.trim();
	}
	if (Object.keys(update).length === 0) {
		res.status(400).json({
			ok: false,
			message: 'Provide at least one editable hospital field',
		});
		return;
	}

	// SERVER TRY/CATCH(500) BLOCK
	try {
		const editedHospital = await prisma.hospital.update({
			where: { id },
			data: update,
		});

		res.status(200).json({
			ok: true,
			message: 'Hospital Updated successfully!',
		});
	} catch (err) {
		const errMsg =
			err instanceof Error ? err.message : 'Something went wrong in server!!';
		res.status(500).json({ ok: false, message: errMsg });
	}
};
