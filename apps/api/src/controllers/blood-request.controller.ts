import type { Request, Response } from 'express';
import validator from 'validator';
import {
	BloodComponent,
	BloodGroup,
	BloodRequestStatus,
	DonationStatus,
} from '../generated/prisma/enums.js';
import type {
	BloodComponent as BloodComponentType,
	BloodGroup as BloodGroupType,
	BloodRequestStatus as BloodRequestStatusType,
} from '../generated/prisma/enums.js';
import { prismaClient as prisma } from '../lib/prisma.js';
import { sendServerError } from '../utils/http-errors.js';
import type { AuthLocals } from '../middlewares/auth.middleware.js';
import {
	getCompatibleDonorBloodGroups,
	isBloodGroupCompatible,
} from '../utils/blood-compatibility.js';
import {
	DONATION_ELIGIBILITY_INTERVAL_DAYS,
	getNextEligibleDonationDate,
	isEligibleToDonate,
} from '../utils/donor-eligibility.js';

const donationInclude = {
	bloodRequest: {
		select: {
			id: true,
			status: true,
		},
	},
} as const;

class RequestActionError extends Error {
	constructor(
		message: string,
		readonly statusCode: number,
	) {
		super(message);
	}
}

type StatusTransitions = Record<
	BloodRequestStatusType,
	readonly BloodRequestStatusType[]
>;

const statusTransitions: StatusTransitions = {
	PENDING: ['FULFILLED', 'CANCELLED'],
	FULFILLED: [],
	CANCELLED: [],
};

const isBloodGroup = (value: unknown): value is BloodGroupType =>
	Object.values(BloodGroup).some((bloodGroup) => bloodGroup === value);

const isBloodComponent = (value: unknown): value is BloodComponentType =>
	Object.values(BloodComponent).some((component) => component === value);

const isBloodRequestStatus = (
	value: unknown,
): value is BloodRequestStatusType =>
	Object.values(BloodRequestStatus).some((status) => status === value);

const getRouteParam = (value: string | string[] | undefined) =>
	Array.isArray(value) ? value[0] : value;

const getStaffForRequest = async (res: Response<unknown, AuthLocals>) => {
	const session = res.locals.session;
	if (!session || session.type !== 'staffMember') return null;

	return prisma.staffMember.findUnique({
		where: { id: session.id },
		select: { id: true, hospitalId: true },
	});
};

const isEditableRequestStatus = (status: BloodRequestStatusType): boolean =>
	status === 'PENDING';

const getRequestStatusTimestamp = (
	status: BloodRequestStatusType,
	changedAt: Date,
) => {
	switch (status) {
		case 'PENDING':
			return { pendingAt: changedAt };
		case 'FULFILLED':
			return { fulfilledAt: changedAt };
		case 'CANCELLED':
			return { cancelledAt: changedAt };
	}
};

const isSerializationConflict = (err: unknown): err is { code: string } =>
	typeof err === 'object'
	&& err !== null
	&& 'code' in err
	&& err.code === 'P2034';

/** Patient names are for hospital staff only; donors never receive them. */
const omitForCaller = (res: Response<unknown, AuthLocals>) => ({
	patientName: res.locals.session?.type !== 'staffMember',
});

export const getAllRequests = async (
	_req: Request,
	res: Response<unknown, AuthLocals>,
): Promise<void> => {
	try {
		const requests = await prisma.bloodRequest.findMany({
			orderBy: { createdAt: 'desc' },
			omit: omitForCaller(res),
		});

		res.status(200).json({
			ok: true,
			message: 'Blood requests retrieved successfully',
			data: requests,
		});
	} catch (err) {
		sendServerError(res, err, 'Could not retrieve blood requests');
	}
};

export const getRequest = async (
	req: Request,
	res: Response<unknown, AuthLocals>,
): Promise<void> => {
	const id = getRouteParam(req.params.id);
	if (!id || !validator.isUUID(id)) {
		res.status(400).json({
			ok: false,
			message: 'A valid blood request id is required',
		});
		return;
	}

	try {
		const request = await prisma.bloodRequest.findUnique({
			where: { id },
			omit: omitForCaller(res),
		});
		if (!request) {
			res.status(404).json({ ok: false, message: 'Blood request not found' });
			return;
		}

		res.status(200).json({
			ok: true,
			message: 'Blood request retrieved successfully',
			data: request,
		});
	} catch (err) {
		sendServerError(res, err, 'Could not retrieve blood request');
	}
};

export const acceptRequest = async (
	req: Request,
	res: Response<unknown, AuthLocals>,
): Promise<void> => {
	const id = getRouteParam(req.params.id);
	if (!id || !validator.isUUID(id)) {
		res.status(400).json({
			ok: false,
			message: 'A valid blood request id is required',
		});
		return;
	}

	const session = res.locals.session;
	if (!session || session.type !== 'donor') {
		res.status(403).json({
			ok: false,
			message: 'Only donors can accept a blood request',
		});
		return;
	}

	try {
		const donation = await prisma.$transaction(
			async (tx) => {
				const request = await tx.bloodRequest.findUnique({
					where: { id },
					select: {
						id: true,
						hospitalId: true,
						bloodGroup: true,
						component: true,
						requiredBy: true,
						status: true,
					},
				});
				if (!request) {
					throw new RequestActionError('Blood request not found', 404);
				}
				if (
					request.status === BloodRequestStatus.FULFILLED
					|| request.status === BloodRequestStatus.CANCELLED
				) {
					throw new RequestActionError(
						'Cannot accept a closed blood request',
						409,
					);
				}

				const donor = await tx.donor.findUnique({
					where: { id: session.id },
					select: {
						id: true,
						status: true,
						bloodGroup: true,
						verificationStatus: true,
						lastDonated: true,
					},
				});
				if (
					!donor
					|| donor.status !== 'ACTIVE'
					|| donor.verificationStatus !== 'VERIFIED'
					|| !donor.bloodGroup
					|| !isBloodGroupCompatible(
						donor.bloodGroup,
						request.bloodGroup,
						request.component,
					)
				) {
					throw new RequestActionError(
						'An active, verified donor with a compatible blood group is required',
						409,
					);
				}
				if (!isEligibleToDonate(donor.lastDonated)) {
					const nextEligible = getNextEligibleDonationDate(donor.lastDonated);
					throw new RequestActionError(
						`Donors must wait ${DONATION_ELIGIBILITY_INTERVAL_DAYS} days between donations; you can donate again from ${nextEligible?.toISOString().slice(0, 10)}`,
						409,
					);
				}

				const existingDonation = await tx.donation.findFirst({
					// A cancelled donation (e.g. after the donor deactivated and came
					// back) does not block accepting the request again.
					where: {
						donorId: donor.id,
						requestId: request.id,
						status: { not: DonationStatus.CANCELLED },
					},
					select: { id: true },
				});
				if (existingDonation) {
					throw new RequestActionError(
						'You already have a donation for this blood request',
						409,
					);
				}

				return tx.donation.create({
					data: {
						donorId: donor.id,
						hospitalId: request.hospitalId,
						requestId: request.id,
						bloodGroup: donor.bloodGroup,
						component: request.component,
						units: 1,
						status: DonationStatus.SCHEDULED,
						scheduledAt: new Date(),
					},
					include: donationInclude,
				});
			},
			{ isolationLevel: 'Serializable' },
		);
		res.status(201).json({
			ok: true,
			message: 'Blood request accepted and donation scheduled successfully',
			data: donation,
		});
	} catch (err) {
		if (err instanceof RequestActionError) {
			res.status(err.statusCode).json({ ok: false, message: err.message });
			return;
		}
		if (isSerializationConflict(err)) {
			res.status(409).json({
				ok: false,
				message: 'Request changed while accepting; reload and try again',
			});
			return;
		}
		sendServerError(res, err, 'Could not accept blood request');
	}
};

export const createRequest = async (
	req: Request,
	res: Response<unknown, AuthLocals>,
): Promise<void> => {
	const body = req.body as Record<string, unknown> | undefined;
	if (!body || typeof body !== 'object' || Array.isArray(body)) {
		res.status(400).json({
			ok: false,
			message: 'A JSON object body is required',
		});
		return;
	}

	const { patientName, bloodGroup, component, units, hospitalId } = body;
	if (
		typeof patientName !== 'string'
		|| patientName.trim().length === 0
		|| !isBloodGroup(bloodGroup)
		|| !isBloodComponent(component)
		|| !Number.isInteger(units)
		|| Number(units) <= 0
		|| typeof hospitalId !== 'string'
		|| !validator.isUUID(hospitalId)
	) {
		res.status(400).json({
			ok: false,
			message:
				'Provide a patient name, valid blood group and component, positive integer units, and valid hospitalId',
		});
		return;
	}

	let requiredBy: Date | null | undefined;
	if (Object.hasOwn(body, 'requiredBy')) {
		if (body.requiredBy === null) {
			requiredBy = null;
		} else if (
			typeof body.requiredBy === 'string'
			&& validator.isISO8601(body.requiredBy, { strict: true })
		) {
			requiredBy = new Date(body.requiredBy);
		} else {
			res.status(400).json({
				ok: false,
				message: 'requiredBy must be a valid ISO 8601 date-time or null',
			});
			return;
		}
	}

	try {
		const staff = await getStaffForRequest(res);
		if (!staff) {
			res.status(403).json({
				ok: false,
				message: 'Only hospital staff can create blood requests',
			});
			return;
		}
		if (hospitalId !== staff.hospitalId) {
			res.status(403).json({
				ok: false,
				message: 'Blood requests can only be created for your hospital',
			});
			return;
		}

		const request = await prisma.bloodRequest.create({
			data: {
				patientName: patientName.trim(),
				bloodGroup,
				component,
				units: Number(units),
				hospitalId: staff.hospitalId,
				status: BloodRequestStatus.PENDING,
				pendingAt: new Date(),
				...(requiredBy !== undefined ? { requiredBy } : {}),
			},
		});
		res.status(201).json({
			ok: true,
			message: 'Blood request created successfully',
			data: request,
		});
	} catch (err) {
		sendServerError(res, err, 'Could not create blood request');
	}
};

export const editRequest = async (
	req: Request,
	res: Response<unknown, AuthLocals>,
): Promise<void> => {
	const id = getRouteParam(req.params.id);
	if (!id || !validator.isUUID(id)) {
		res.status(400).json({
			ok: false,
			message: 'A valid blood request id is required',
		});
		return;
	}

	const body = req.body as Record<string, unknown> | undefined;
	if (!body || typeof body !== 'object' || Array.isArray(body)) {
		res.status(400).json({
			ok: false,
			message: 'A JSON object body is required',
		});
		return;
	}
	const editableFields = [
		'patientName',
		'bloodGroup',
		'component',
		'units',
		'requiredBy',
	];
	if (Object.keys(body).some((field) => !editableFields.includes(field))) {
		res.status(400).json({
			ok: false,
			message:
				'Only patientName, bloodGroup, component, units, and requiredBy can be edited',
		});
		return;
	}

	const data: {
		patientName?: string;
		bloodGroup?: BloodGroupType;
		component?: BloodComponentType;
		units?: number;
		requiredBy?: Date | null;
	} = {};

	if (Object.hasOwn(body, 'patientName')) {
		if (
			typeof body.patientName !== 'string'
			|| body.patientName.trim().length === 0
		) {
			res.status(400).json({
				ok: false,
				message: 'patientName must be a non-empty string',
			});
			return;
		}
		data.patientName = body.patientName.trim();
	}
	if (Object.hasOwn(body, 'bloodGroup')) {
		if (!isBloodGroup(body.bloodGroup)) {
			res.status(400).json({ ok: false, message: 'Invalid bloodGroup' });
			return;
		}
		data.bloodGroup = body.bloodGroup;
	}
	if (Object.hasOwn(body, 'component')) {
		if (!isBloodComponent(body.component)) {
			res.status(400).json({ ok: false, message: 'Invalid component' });
			return;
		}
		data.component = body.component;
	}
	if (Object.hasOwn(body, 'units')) {
		if (!Number.isInteger(body.units) || Number(body.units) <= 0) {
			res.status(400).json({
				ok: false,
				message: 'units must be a positive integer',
			});
			return;
		}
		data.units = Number(body.units);
	}
	if (Object.hasOwn(body, 'requiredBy')) {
		if (body.requiredBy === null) {
			data.requiredBy = null;
		} else if (
			typeof body.requiredBy === 'string'
			&& validator.isISO8601(body.requiredBy, { strict: true })
		) {
			data.requiredBy = new Date(body.requiredBy);
		} else {
			res.status(400).json({
				ok: false,
				message: 'requiredBy must be a valid ISO 8601 date-time or null',
			});
			return;
		}
	}

	if (Object.keys(data).length === 0) {
		res.status(400).json({
			ok: false,
			message: 'Provide at least one editable blood request field',
		});
		return;
	}

	try {
		const staff = await getStaffForRequest(res);
		if (!staff) {
			res.status(403).json({
				ok: false,
				message: 'Only hospital staff can edit blood requests',
			});
			return;
		}

		const request = await prisma.bloodRequest.findFirst({
			where: { id, hospitalId: staff.hospitalId },
			select: {
				id: true,
				status: true,
				bloodGroup: true,
				component: true,
			},
		});
		if (!request) {
			res.status(404).json({ ok: false, message: 'Blood request not found' });
			return;
		}
		if (!isEditableRequestStatus(request.status)) {
			res.status(409).json({
				ok: false,
				message: 'Only pending requests can be edited',
			});
			return;
		}
		const nextBloodGroup = data.bloodGroup ?? request.bloodGroup;
		const nextComponent = data.component ?? request.component;
		if (
			nextBloodGroup !== request.bloodGroup
			|| nextComponent !== request.component
		) {
			const linkedDonations = await prisma.donation.findMany({
				where: {
					requestId: id,
					status: {
						in: [
							DonationStatus.SCHEDULED,
							DonationStatus.COLLECTED,
							DonationStatus.VERIFIED,
						],
					},
				},
				select: { bloodGroup: true },
			});
			if (
				linkedDonations.some(
					(donation) =>
						!isBloodGroupCompatible(
							donation.bloodGroup,
							nextBloodGroup,
							nextComponent,
						),
				)
			) {
				res.status(409).json({
					ok: false,
					message:
						'Cannot change the request blood group or component because linked donations would no longer be compatible',
				});
				return;
			}
		}

		const updated = await prisma.bloodRequest.updateMany({
			where: {
				id,
				hospitalId: staff.hospitalId,
				status: BloodRequestStatus.PENDING,
			},
			data,
		});
		if (updated.count !== 1) {
			res.status(409).json({
				ok: false,
				message: 'Blood request changed while the update was being processed',
			});
			return;
		}

		const updatedRequest = await prisma.bloodRequest.findUnique({
			where: { id },
		});
		res.status(200).json({
			ok: true,
			message: 'Blood request updated successfully',
			data: updatedRequest,
		});
	} catch (err) {
		sendServerError(res, err, 'Could not update blood request');
	}
};

export const updateRequestStatus = async (
	req: Request,
	res: Response<unknown, AuthLocals>,
): Promise<void> => {
	const id = getRouteParam(req.params.id);
	const nextStatus = getRouteParam(req.params.status);
	if (!id || !validator.isUUID(id)) {
		res.status(400).json({
			ok: false,
			message: 'A valid blood request id is required',
		});
		return;
	}
	if (!isBloodRequestStatus(nextStatus)) {
		res.status(400).json({
			ok: false,
			message: 'A valid blood request status is required',
		});
		return;
	}

	try {
		const staff = await getStaffForRequest(res);
		if (!staff) {
			res.status(403).json({
				ok: false,
				message: 'Only hospital staff can update blood request status',
			});
			return;
		}

		const updatedRequest = await prisma.$transaction(
			async (tx) => {
				const request = await tx.bloodRequest.findFirst({
					where: { id, hospitalId: staff.hospitalId },
					select: {
						id: true,
						status: true,
						units: true,
						bloodGroup: true,
						component: true,
					},
				});
				if (!request) {
					throw new RequestActionError('Blood request not found', 404);
				}
				if (!statusTransitions[request.status].includes(nextStatus)) {
					throw new RequestActionError(
						`Cannot change blood request from ${request.status} to ${nextStatus}`,
						409,
					);
				}

				if (nextStatus === BloodRequestStatus.FULFILLED) {
					const hospital = await tx.hospital.findUnique({
						where: { id: staff.hospitalId },
						select: { inventoryId: true },
					});
					if (!hospital) {
						throw new RequestActionError('Hospital inventory not found', 409);
					}

					const compatibleBloodGroups = getCompatibleDonorBloodGroups(
						request.bloodGroup,
						request.component,
					);
					const matchingStocks = await tx.inventoryStock.findMany({
						where: {
							inventoryId: hospital.inventoryId,
							bloodGroup: { in: compatibleBloodGroups },
							component: request.component,
							availableUnits: { gt: 0 },
						},
						orderBy: { bloodGroup: 'asc' },
						select: { id: true, availableUnits: true },
					});
					const availableUnits = matchingStocks.reduce(
						(total, stock) => total + stock.availableUnits,
						0,
					);
					if (availableUnits < request.units) {
						throw new RequestActionError(
							`Request can only be fulfilled when hospital inventory has at least ${request.units} available matching units`,
							409,
						);
					}

					let unitsRemaining = request.units;
					for (const stock of matchingStocks) {
						const unitsToDeduct = Math.min(
							unitsRemaining,
							stock.availableUnits,
						);
						const deducted = await tx.inventoryStock.updateMany({
							where: {
								id: stock.id,
								availableUnits: { gte: unitsToDeduct },
							},
							data: { availableUnits: { decrement: unitsToDeduct } },
						});
						if (deducted.count !== 1) {
							throw new RequestActionError(
								'Matching hospital inventory changed; reload and try again',
								409,
							);
						}
						unitsRemaining -= unitsToDeduct;
						if (unitsRemaining === 0) break;
					}
				}

				const updated = await tx.bloodRequest.updateMany({
					where: {
						id,
						hospitalId: staff.hospitalId,
						status: request.status,
					},
					data: {
						status: nextStatus,
						...getRequestStatusTimestamp(nextStatus, new Date()),
					},
				});
				if (updated.count !== 1) {
					throw new RequestActionError(
						'Blood request status changed; reload and try again',
						409,
					);
				}

				return tx.bloodRequest.findUniqueOrThrow({
					where: { id },
				});
			},
			{ isolationLevel: 'Serializable' },
		);
		res.status(200).json({
			ok: true,
			message: `Blood request marked ${nextStatus.toLowerCase()}`,
			data: updatedRequest,
		});
	} catch (err) {
		if (err instanceof RequestActionError) {
			res.status(err.statusCode).json({ ok: false, message: err.message });
			return;
		}
		if (isSerializationConflict(err)) {
			res.status(409).json({
				ok: false,
				message: 'Blood request or inventory changed; reload and try again',
			});
			return;
		}
		sendServerError(res, err, 'Could not update blood request');
	}
};
