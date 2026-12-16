const idParameter = {
	name: 'id',
	in: 'path',
	required: true,
	schema: { type: 'string', format: 'uuid' },
};

const response = (description: string) => ({
	description,
	content: {
		'application/json': {
			schema: { $ref: '#/components/schemas/ApiResponse' },
		},
	},
});

const secured = [{ bearerAuth: [] }];

const openApiDocument = {
	openapi: '3.0.3',
	info: {
		title: 'BloodConnect API',
		version: '1.0.0',
		description:
			'API for coordinating blood requests, donors, hospitals, donations, and hospital blood inventory.',
	},
	servers: [{ url: '/', description: 'Current server' }],
	tags: [
		{ name: 'Staff' },
		{ name: 'Donors' },
		{ name: 'Hospitals' },
		{ name: 'Blood requests' },
		{ name: 'Donations' },
	],
	components: {
		securitySchemes: {
			bearerAuth: {
				type: 'http',
				scheme: 'bearer',
				bearerFormat: 'JWT',
				description: 'Use the token returned by a donor or staff login endpoint.',
			},
		},
		schemas: {
			ApiResponse: {
				type: 'object',
				properties: {
					ok: { type: 'boolean' },
					message: { type: 'string' },
					data: {},
					token: { type: 'string' },
					user: {},
				},
			},
			ErrorResponse: {
				type: 'object',
				required: ['ok', 'message'],
				properties: {
					ok: { type: 'boolean', example: false },
					message: { type: 'string' },
				},
			},
			BloodGroup: {
				type: 'string',
				enum: [
					'A_POSITIVE',
					'A_NEGATIVE',
					'B_POSITIVE',
					'B_NEGATIVE',
					'AB_POSITIVE',
					'AB_NEGATIVE',
					'O_POSITIVE',
					'O_NEGATIVE',
				],
			},
			BloodComponent: {
				type: 'string',
				enum: ['WHOLE_BLOOD', 'RED_CELLS', 'PLATELETS', 'PLASMA'],
			},
			BloodRequestStatus: {
				type: 'string',
				enum: ['PENDING', 'FULFILLED', 'CANCELLED'],
			},
			LoginRequest: {
				type: 'object',
				required: ['email', 'password'],
				properties: {
					email: { type: 'string', format: 'email' },
					password: { type: 'string', format: 'password' },
				},
			},
			DonorRegistration: {
				type: 'object',
				required: [
					'firstName',
					'lastName',
					'email',
					'password',
					'contactPhone',
				],
				properties: {
					firstName: { type: 'string' },
					lastName: { type: 'string' },
					email: { type: 'string', format: 'email' },
					password: { type: 'string', format: 'password' },
					contactPhone: { type: 'string' },
					bloodGroup: { $ref: '#/components/schemas/BloodGroup' },
				},
			},
			StaffCreate: {
				type: 'object',
				required: [
					'firstName',
					'lastName',
					'email',
					'password',
					'hospitalId',
					'role',
				],
				properties: {
					firstName: { type: 'string' },
					lastName: { type: 'string' },
					email: { type: 'string', format: 'email' },
					password: { type: 'string', format: 'password' },
					hospitalId: { type: 'string', format: 'uuid' },
					role: {
						type: 'string',
						enum: ['COORDINATOR', 'MEDICAL_VERIFIER'],
					},
				},
			},
			HospitalCreate: {
				type: 'object',
				required: ['name', 'city', 'contactPhone'],
				properties: {
					name: { type: 'string' },
					city: { type: 'string' },
					contactPhone: { type: 'string' },
				},
			},
			HospitalUpdate: {
				type: 'object',
				properties: {
					name: { type: 'string' },
					city: { type: 'string' },
					contactPhone: { type: 'string' },
				},
				minProperties: 1,
			},
			BloodRequestCreate: {
				type: 'object',
				required: [
					'patientName',
					'bloodGroup',
					'component',
					'units',
					'hospitalId',
				],
				properties: {
					patientName: { type: 'string' },
					bloodGroup: { $ref: '#/components/schemas/BloodGroup' },
					component: { $ref: '#/components/schemas/BloodComponent' },
					units: { type: 'integer', minimum: 1 },
					hospitalId: { type: 'string', format: 'uuid' },
					requiredBy: { type: 'string', format: 'date-time', nullable: true },
				},
			},
			BloodRequestUpdate: {
				type: 'object',
				properties: {
					patientName: { type: 'string' },
					bloodGroup: { $ref: '#/components/schemas/BloodGroup' },
					component: { $ref: '#/components/schemas/BloodComponent' },
					units: { type: 'integer', minimum: 1 },
					requiredBy: { type: 'string', format: 'date-time', nullable: true },
				},
				additionalProperties: false,
				minProperties: 1,
			},
			InventoryAdjustment: {
				type: 'object',
				required: ['bloodGroup', 'component', 'units', 'operation'],
				properties: {
					bloodGroup: { $ref: '#/components/schemas/BloodGroup' },
					component: { $ref: '#/components/schemas/BloodComponent' },
					units: { type: 'integer', minimum: 1 },
					operation: {
						type: 'string',
						enum: ['ADD', 'REMOVE', 'RESERVE', 'RELEASE'],
					},
				},
			},
			DonationCreate: {
				type: 'object',
				required: ['donorId'],
				properties: {
					donorId: { type: 'string', format: 'uuid' },
					requestId: { type: 'string', format: 'uuid', nullable: true },
				},
			},
			DonationEdit: {
				type: 'object',
				properties: {
					requestId: { type: 'string', format: 'uuid', nullable: true },
					component: { $ref: '#/components/schemas/BloodComponent' },
					units: { type: 'integer', minimum: 1 },
					expiresAt: { type: 'string', format: 'date-time', nullable: true },
				},
				minProperties: 1,
			},
			DonationStatusUpdate: {
				type: 'object',
				required: ['status'],
				properties: {
					status: {
						type: 'string',
						enum: ['COLLECTED', 'VERIFIED', 'REJECTED', 'EXPIRED'],
					},
				},
			},
		},
	},
	paths: {
		'/staff': {
			get: {
				tags: ['Staff'],
				summary: 'List staff members (hospital admin)',
				security: secured,
				responses: { '200': response('Staff list'), '404': response('No staff found') },
			},
		},
		'/staff/hospital/{hid}': {
			get: {
				tags: ['Staff'],
				summary: 'List staff at a hospital',
				parameters: [{ ...idParameter, name: 'hid' }],
				responses: { '200': response('Hospital staff'), '404': response('No staff found') },
			},
		},
		'/staff/member/{id}': {
			get: {
				tags: ['Staff'],
				summary: 'Get a staff member',
				parameters: [idParameter],
				responses: { '200': response('Staff member'), '404': response('Staff member not found') },
			},
		},
		'/staff/new': {
			post: {
				tags: ['Staff'],
				summary: 'Create a staff account',
				description: 'Requires an authenticated hospital administrator. HOSPITAL_ADMIN cannot be assigned through this endpoint.',
				security: secured,
				requestBody: {
					required: true,
					content: { 'application/json': { schema: { $ref: '#/components/schemas/StaffCreate' } } },
				},
				responses: { '200': response('Staff member created'), '401': response('Unauthorized'), '403': response('Forbidden') },
			},
		},
		'/staff/login': {
			post: {
				tags: ['Staff'],
				summary: 'Log in as staff',
				requestBody: {
					required: true,
					content: { 'application/json': { schema: { $ref: '#/components/schemas/LoginRequest' } } },
				},
				responses: { '200': response('JWT token and staff profile'), '401': response('Invalid credentials') },
			},
		},
		'/staff/edit/{id}': {
			post: {
				tags: ['Staff'],
				summary: 'Edit a staff account',
				description: 'Currently registered without authentication middleware.',
				parameters: [idParameter],
				requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', additionalProperties: true } } } },
				responses: { '200': response('Staff account updated'), '404': response('Staff member not found') },
			},
		},
		'/staff/status/{action}/{id}': {
			put: {
				tags: ['Staff'],
				summary: 'Change a staff account status',
				description: 'Supported action values: suspend, activate, inactivate. Requires a hospital administrator.',
				security: secured,
				parameters: [
					{ name: 'action', in: 'path', required: true, schema: { type: 'string', enum: ['suspend', 'activate', 'inactivate'] } },
					idParameter,
				],
				responses: { '200': response('Staff status updated'), '401': response('Unauthorized'), '403': response('Forbidden') },
			},
		},
		'/staff/role/{role}/{id}': {
			patch: {
				tags: ['Staff'],
				summary: 'Change a staff role',
				description: 'Supported role values: admin, verifier, coordinator. The admin role route is currently registered without authentication; other role changes require a hospital administrator.',
				parameters: [
					{ name: 'role', in: 'path', required: true, schema: { type: 'string', enum: ['admin', 'verifier', 'coordinator'] } },
					idParameter,
				],
				responses: { '200': response('Staff role updated'), '401': response('Unauthorized'), '403': response('Forbidden') },
			},
		},
		'/donors': {
			get: {
				tags: ['Donors'],
				summary: 'List donors',
				security: secured,
				responses: { '200': response('Donor list'), '401': response('Unauthorized') },
			},
		},
		'/donors/{id}': {
			get: {
				tags: ['Donors'],
				summary: 'Get a donor',
				description: 'Requires authentication. The current route does not enforce ownership.',
				security: secured,
				parameters: [idParameter],
				responses: { '200': response('Donor'), '401': response('Unauthorized'), '404': response('Donor not found') },
			},
			delete: {
				tags: ['Donors'],
				summary: 'Invoke the donor edit handler with DELETE',
				description: 'This currently invokes the edit controller rather than deleting the donor. Requires a hospital admin token.',
				parameters: [idParameter],
				responses: { '200': response('Donor updated'), '401': response('Unauthorized') },
			},
		},
		'/donors/new': {
			post: {
				tags: ['Donors'],
				summary: 'Register a donor',
				requestBody: {
					required: true,
					content: { 'application/json': { schema: { $ref: '#/components/schemas/DonorRegistration' } } },
				},
				responses: { '200': response('Donor registered'), '400': response('Invalid donor details') },
			},
		},
		'/donors/login': {
			post: {
				tags: ['Donors'],
				summary: 'Log in as a donor',
				requestBody: {
					required: true,
					content: { 'application/json': { schema: { $ref: '#/components/schemas/LoginRequest' } } },
				},
				responses: { '200': response('JWT token and donor profile'), '401': response('Invalid credentials') },
			},
		},
		'/donors/edit/{id}': {
			post: {
				tags: ['Donors'],
				summary: 'Edit a donor profile',
				description: 'Currently registered with owner middleware but without the authentication middleware required to establish a session.',
				parameters: [idParameter],
				requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', additionalProperties: true } } } },
				responses: { '200': response('Donor updated'), '401': response('Unauthorized'), '403': response('Forbidden') },
			},
		},
		'/hospitals': {
			get: {
				tags: ['Hospitals'],
				summary: 'List hospitals',
				responses: { '200': response('Hospital list'), '404': response('No hospitals found') },
			},
		},
		'/hospitals/new': {
			post: {
				tags: ['Hospitals'],
				summary: 'Create a hospital and its inventory',
				security: secured,
				requestBody: {
					required: true,
					content: { 'application/json': { schema: { $ref: '#/components/schemas/HospitalCreate' } } },
				},
				responses: { '200': response('Hospital created'), '401': response('Unauthorized'), '403': response('Forbidden') },
			},
		},
		'/hospitals/{id}': {
			get: {
				tags: ['Hospitals'],
				summary: 'Get a hospital',
				security: secured,
				parameters: [idParameter],
				responses: { '200': response('Hospital'), '401': response('Unauthorized'), '404': response('Hospital not found') },
			},
		},
		'/hospitals/edit/{id}': {
			post: {
				tags: ['Hospitals'],
				summary: 'Edit a hospital',
				security: secured,
				parameters: [idParameter],
				requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/HospitalUpdate' } } } },
				responses: { '200': response('Hospital updated'), '401': response('Unauthorized'), '403': response('Forbidden') },
			},
		},
		'/hospitals/{id}/inventory': {
			get: {
				tags: ['Hospitals'],
				summary: 'Get hospital inventory (staff)',
				security: secured,
				parameters: [idParameter],
				responses: { '200': response('Inventory with blood-group/component stock rows'), '404': response('Hospital not found') },
			},
		},
		'/hospitals/{id}/inventory/adjust': {
			post: {
				tags: ['Hospitals'],
				summary: 'Adjust hospital inventory',
				security: secured,
				parameters: [idParameter],
				requestBody: {
					required: true,
					content: { 'application/json': { schema: { $ref: '#/components/schemas/InventoryAdjustment' } } },
				},
				responses: { '200': response('Inventory adjusted'), '400': response('Invalid adjustment'), '401': response('Unauthorized'), '403': response('Forbidden'), '409': response('Insufficient units') },
			},
		},
		'/requests': {
			get: {
				tags: ['Blood requests'],
				summary: 'List blood requests',
				security: secured,
				responses: { '200': response('Blood requests') },
			},
		},
		'/requests/new': {
			post: {
				tags: ['Blood requests'],
				summary: 'Create a blood request',
				description: 'Hospital staff can create requests for their own hospital.',
				security: secured,
				requestBody: {
					required: true,
					content: { 'application/json': { schema: { $ref: '#/components/schemas/BloodRequestCreate' } } },
				},
				responses: { '201': response('Blood request created'), '400': response('Invalid request'), '401': response('Unauthorized'), '403': response('Hospital staff required or hospital mismatch') },
			},
		},
		'/requests/edit/{id}': {
			patch: {
				tags: ['Blood requests'],
				summary: 'Edit a blood request',
				description: 'Hospital staff can edit pending requests belonging to their hospital.',
				security: secured,
				parameters: [idParameter],
				requestBody: {
					required: true,
					content: { 'application/json': { schema: { $ref: '#/components/schemas/BloodRequestUpdate' } } },
				},
				responses: { '200': response('Blood request updated'), '400': response('Invalid request fields'), '401': response('Unauthorized'), '403': response('Hospital staff required'), '404': response('Request not found'), '409': response('Request is no longer editable or changed concurrently') },
			},
		},
		'/requests/{id}': {
			get: {
				tags: ['Blood requests'],
				summary: 'Get a blood request',
				security: secured,
				parameters: [idParameter],
				responses: { '200': response('Blood request'), '400': response('Invalid request id'), '404': response('Request not found') },
			},
		},
		'/requests/{id}/accept': {
			post: {
				tags: ['Blood requests'],
				summary: 'Accept a request',
				description: 'Verified donors with a matching blood group can accept an active request. Acceptance is recorded as a scheduled donation.',
				security: secured,
				parameters: [idParameter],
				responses: { '201': response('Request accepted and donation scheduled'), '400': response('Invalid request'), '401': response('Unauthorized'), '403': response('Donor account required'), '404': response('Request not found'), '409': response('Request is unavailable, donor is ineligible, or the donor already accepted') },
			},
		},
		'/requests/{id}/{status}': {
			patch: {
				tags: ['Blood requests'],
				summary: 'Advance or cancel a blood request',
				description: 'Hospital staff can transition requests belonging to their hospital from PENDING to FULFILLED or CANCELLED. Fulfillment requires available inventory matching the request blood group and component to be at least the requested units. The API deducts the requested units from inventory atomically with fulfillment; linked donations do not determine fulfillment. FULFILLED and CANCELLED are terminal. Coordination and scheduling are represented by linked donations.',
				security: secured,
				parameters: [
					idParameter,
					{ name: 'status', in: 'path', required: true, schema: { $ref: '#/components/schemas/BloodRequestStatus' } },
				],
				responses: { '200': response('Blood request status updated'), '400': response('Invalid request id or status'), '401': response('Unauthorized'), '403': response('Hospital staff required'), '404': response('Request not found'), '409': response('Invalid status transition, insufficient matching inventory, or concurrent change') },
			},
		},
		'/donations': {
			get: {
				tags: ['Donations'],
				summary: 'List donations visible to the caller',
				description: 'Donors see only their own donations; staff see donations at their hospital.',
				security: secured,
				responses: { '200': response('Donation list'), '401': response('Unauthorized') },
			},
		},
		'/donations/new': {
			post: {
				tags: ['Donations'],
				summary: 'Record a scheduled whole-blood donation',
				description: 'Hospital staff only. The donor must have a verified blood group. requestId is optional.',
				security: secured,
				requestBody: {
					required: true,
					content: { 'application/json': { schema: { $ref: '#/components/schemas/DonationCreate' } } },
				},
				responses: { '201': response('Donation scheduled'), '400': response('Invalid donor or request'), '401': response('Unauthorized'), '403': response('Staff required') },
			},
		},
		'/donations/edit/{id}': {
			post: {
				tags: ['Donations'],
				summary: 'Edit a scheduled or collected donation',
				description: 'Hospital staff may update requestId, component, units, and expiresAt before verification.',
				security: secured,
				parameters: [idParameter],
				requestBody: {
					required: true,
					content: { 'application/json': { schema: { $ref: '#/components/schemas/DonationEdit' } } },
				},
				responses: { '200': response('Donation updated'), '400': response('Invalid fields'), '401': response('Unauthorized'), '403': response('Staff required'), '409': response('Donation cannot be edited in its current state') },
			},
		},
		'/donations/{id}': {
			get: {
				tags: ['Donations'],
				summary: 'Get a donation',
				security: secured,
				parameters: [idParameter],
				responses: { '200': response('Donation'), '401': response('Unauthorized'), '404': response('Donation not found or outside caller scope') },
			},
		},
		'/donations/{id}/status': {
			patch: {
				tags: ['Donations'],
				summary: 'Advance a donation status',
				description: 'COLLECTED is set by hospital staff. VERIFIED, REJECTED, and EXPIRED require a medical verifier or hospital administrator. Verification requires a future expiry date and atomically adds units to inventory.',
				security: secured,
				parameters: [idParameter],
				requestBody: {
					required: true,
					content: { 'application/json': { schema: { $ref: '#/components/schemas/DonationStatusUpdate' } } },
				},
				responses: { '200': response('Donation status updated'), '400': response('Invalid status'), '401': response('Unauthorized'), '403': response('Forbidden'), '409': response('Invalid state transition or expiry') },
			},
		},
	},
} as const;

export default openApiDocument;
