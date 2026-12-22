// Arabic for messages the API sends (errors and confirmations). The API
// answers in English; the client translates what it shows. Unknown messages
// are shown as sent.
//
// Keys are compared after normalize(): lower case, trailing "." / "!" removed.

const exact: Record<string, string> = {
	// Sessions and access
	'unauthorized': 'غير مصرّح. سجّل الدخول مرة أخرى',
	'action forbidden': 'هذا الإجراء غير مسموح به',
	'wrong email or password': 'البريد الإلكتروني أو كلمة المرور غير صحيحة',
	'email and password are required': 'البريد الإلكتروني وكلمة المرور مطلوبان',
	'make sure you entered the email and password': 'تأكد من إدخال البريد الإلكتروني وكلمة المرور',
	'make sure email and password are included': 'تأكد من إدخال البريد الإلكتروني وكلمة المرور',
	'make sure all inputs are included': 'تأكد من تعبئة جميع الحقول',
	'this user account was not found': 'لم يتم العثور على هذا الحساب',
	'this account is deactivated; reactivate it to sign in': 'هذا الحساب معطّل؛ أعد تفعيله لتسجيل الدخول',
	'this account is already active; sign in instead': 'هذا الحساب نشط بالفعل؛ سجّل الدخول بدلاً من ذلك',
	'this user account is suspended': 'هذا الحساب موقوف',
	'this user account is inactive': 'هذا الحساب غير نشط',
	'this staff account is suspended; contact a hospital administrator': 'حساب الموظف هذا موقوف؛ تواصل مع مسؤول المستشفى',
	'this staff account is inactive; contact a hospital administrator': 'حساب الموظف هذا غير نشط؛ تواصل مع مسؤول المستشفى',
	'could not verify the session, please try again': 'تعذّر التحقق من الجلسة، يرجى المحاولة مرة أخرى',
	'could not check access, please try again': 'تعذّر التحقق من الصلاحيات، يرجى المحاولة مرة أخرى',
	'could not sign in, please try again': 'تعذّر تسجيل الدخول، يرجى المحاولة مرة أخرى',
	'could not load your account': 'تعذّر تحميل حسابك',
	'authentication is not set up': 'لم يتم إعداد المصادقة على الخادم',
	"authentication isn't configured": 'لم يتم إعداد المصادقة على الخادم',
	'only hospital staff can access this resource': 'هذا المورد متاح لموظفي المستشفى فقط',
	'you can only manage your own hospital': 'يمكنك إدارة مستشفاك فقط',
	'a json object body is required': 'يجب إرسال بيانات بصيغة JSON',
	'request param missing': 'معامل الطلب مفقود',

	// Registration and profiles
	'that email is already in use': 'هذا البريد الإلكتروني مستخدم بالفعل',
	'that email is already registered': 'هذا البريد الإلكتروني مسجّل بالفعل',
	'enter valid donor details and a valid email address': 'أدخل بيانات متبرع صحيحة وبريدًا إلكترونيًا صالحًا',
	'a valid email is required': 'يلزم بريد إلكتروني صالح',
	'bloodgroup must be a valid blood group or null': 'يجب أن تكون فصيلة الدم صحيحة أو فارغة',
	'bloodgroup must be a valid blood group or empty': 'يجب أن تكون فصيلة الدم صحيحة أو فارغة',
	'invalid bloodgroup': 'فصيلة دم غير صحيحة',
	'donor not found': 'لم يتم العثور على المتبرع',
	'a valid donor id is required': 'يلزم معرّف متبرع صالح',
	'a valid donorid is required': 'يلزم معرّف متبرع صالح',
	'donor profile updated successfully': 'تم تحديث ملف المتبرع بنجاح',
	'could not update the donor profile': 'تعذّر تحديث ملف المتبرع',
	'donor verification status updated successfully': 'تم تحديث حالة توثيق المتبرع بنجاح',
	'status must be verified or rejected': 'يجب أن تكون الحالة "موثّق" أو "مرفوض"',
	'only medical verifiers or hospital administrators can review registrations': 'مراجعة التسجيلات متاحة للمراجعين الطبيين ومسؤولي المستشفى فقط',
	'only hospital staff can review donor registrations': 'مراجعة تسجيلات المتبرعين متاحة لموظفي المستشفى فقط',
	'your account has been reactivated': 'تمت إعادة تفعيل حسابك',
	'your account has been deactivated': 'تم تعطيل حسابك',
	'could not reactivate the account': 'تعذّرت إعادة تفعيل الحساب',
	'could not deactivate the account': 'تعذّر تعطيل الحساب',
	'donor account suspended': 'تم إيقاف حساب المتبرع',
	'donor is already suspended': 'المتبرع موقوف بالفعل',
	'donor account reactivated': 'تمت إعادة تفعيل حساب المتبرع',
	'donor account is already active': 'حساب المتبرع نشط بالفعل',
	'could not suspend the donor': 'تعذّر إيقاف المتبرع',
	'could not reactivate the donor': 'تعذّرت إعادة تفعيل المتبرع',
	'only a hospital administrator can lift a suspension': 'رفع الإيقاف متاح لمسؤول المستشفى فقط',

	// Staff
	'staff member was not found': 'لم يتم العثور على الموظف',
	'staff member id was not found': 'لم يتم العثور على معرّف الموظف',
	'a valid staff member id is required': 'يلزم معرّف موظف صالح',
	'a valid staff member id and status action are required': 'يلزم معرّف موظف صالح وإجراء حالة',
	'a valid staff member id and role are required': 'يلزم معرّف موظف صالح ودور',
	'staff member created successfully': 'تمت إضافة الموظف بنجاح',
	'staff member was updated successfully': 'تم تحديث بيانات الموظف بنجاح',
	'staff role changed successfully': 'تم تغيير دور الموظف بنجاح',
	'staff member account activated successfully': 'تم تفعيل حساب الموظف بنجاح',
	'staff member account deactivated successfully': 'تم تعطيل حساب الموظف بنجاح',
	'staff member account suspended successfully': 'تم إيقاف حساب الموظف بنجاح',
	'could not update the staff member': 'تعذّر تحديث بيانات الموظف',
	'you can only add staff to your own hospital': 'يمكنك إضافة موظفين إلى مستشفاك فقط',
	'you cannot change your own role or account status': 'لا يمكنك تغيير دورك أو حالة حسابك',
	'you are not allowed to add this admin role': 'غير مسموح لك بإضافة دور المسؤول هذا',
	'role must be coordinator or medical_verifier': 'يجب أن يكون الدور "منسق" أو "مراجع طبي"',
	'provide at least one of: firstname, lastname, email': 'أدخل واحدًا على الأقل من: الاسم الأول، اسم العائلة، البريد الإلكتروني',

	// Hospitals and inventory
	'hospital id is required': 'معرّف المستشفى مطلوب',
	'hospital id was not provided': 'لم يتم تحديد معرّف المستشفى',
	'hospital could not be found': 'تعذّر العثور على المستشفى',
	'no hospitals were found': 'لم يتم العثور على مستشفيات',
	'error retreiving hospitals': 'خطأ في جلب المستشفيات',
	'hospital updated successfully': 'تم تحديث بيانات المستشفى بنجاح',
	'provide at least one editable hospital field': 'أدخل حقلًا واحدًا على الأقل من بيانات المستشفى',
	'hospital inventory not found': 'لم يتم العثور على مخزون المستشفى',
	'hospital inventory adjusted successfully': 'تم تعديل مخزون المستشفى بنجاح',
	'inventory stock not found': 'لم يتم العثور على رصيد المخزون',
	'id was not found': 'لم يتم العثور على المعرّف',

	// Blood requests
	'blood request not found': 'لم يتم العثور على طلب الدم',
	'a valid blood request id is required': 'يلزم معرّف طلب دم صالح',
	'a valid blood request status is required': 'يلزم حالة طلب دم صالحة',
	'invalid requestid': 'معرّف الطلب غير صالح',
	'invalid component': 'مكوّن دم غير صالح',
	'a valid component is required': 'يلزم مكوّن دم صالح',
	'units must be a positive integer': 'يجب أن يكون عدد الوحدات عددًا صحيحًا موجبًا',
	'patientname must be a non-empty string': 'اسم المريض مطلوب',
	'requiredby must be a valid iso 8601 date-time or null': 'يجب أن يكون الموعد النهائي تاريخًا ووقتًا صالحين أو فارغًا',
	'blood requests can only be created for your hospital': 'يمكن إنشاء طلبات الدم لمستشفاك فقط',
	'only pending requests can be edited': 'يمكن تعديل الطلبات قيد الانتظار فقط',
	'provide at least one editable blood request field': 'أدخل حقلًا واحدًا على الأقل من بيانات الطلب',
	'only hospital staff can create blood requests': 'إنشاء طلبات الدم متاح لموظفي المستشفى فقط',
	'only hospital staff can edit blood requests': 'تعديل طلبات الدم متاح لموظفي المستشفى فقط',
	'only hospital staff can update blood request status': 'تحديث حالة طلبات الدم متاح لموظفي المستشفى فقط',
	'only donors can accept a blood request': 'قبول طلبات الدم متاح للمتبرعين فقط',
	'request changed while accepting; reload and try again': 'تغيّر الطلب أثناء القبول؛ أعد التحميل وحاول مرة أخرى',
	'blood request or inventory changed; reload and try again': 'تغيّر الطلب أو المخزون؛ أعد التحميل وحاول مرة أخرى',
	'blood request changed while the update was being processed': 'تغيّر طلب الدم أثناء معالجة التحديث',
	'blood request created successfully': 'تم إنشاء طلب الدم بنجاح',
	'blood request updated successfully': 'تم تحديث طلب الدم بنجاح',
	'blood request accepted and donation scheduled successfully': 'تم قبول طلب الدم وجدولة التبرع بنجاح',
	'blood request marked pending': 'تم تعيين طلب الدم كقيد الانتظار',
	'blood request marked fulfilled': 'تم تعيين طلب الدم كمُلبّى',
	'blood request marked cancelled': 'تم تعيين طلب الدم كملغى',
	'could not accept blood request': 'تعذّر قبول طلب الدم',
	'could not create blood request': 'تعذّر إنشاء طلب الدم',
	'could not retrieve blood request': 'تعذّر جلب طلب الدم',
	'could not retrieve blood requests': 'تعذّر جلب طلبات الدم',
	'could not update blood request': 'تعذّر تحديث طلب الدم',

	// Donations
	'donation not found': 'لم يتم العثور على التبرع',
	'a valid donation id is required': 'يلزم معرّف تبرع صالح',
	'the donor must be active and have a verified blood group before donation': 'يجب أن يكون المتبرع نشطًا وفصيلة دمه موثّقة قبل التبرع',
	'only scheduled or collected donations can be edited': 'يمكن تعديل التبرعات المجدولة أو المجمّعة فقط',
	'no editable donation fields provided': 'لم يتم إدخال أي حقل قابل للتعديل',
	'status must be collected, verified, rejected, or expired': 'يجب أن تكون الحالة: مُجمّع، موثّق، مرفوض، أو منتهي الصلاحية',
	'expiresat must be in the future': 'يجب أن يكون تاريخ انتهاء الصلاحية في المستقبل',
	'expiresat must be a valid date or null': 'يجب أن يكون تاريخ انتهاء الصلاحية صالحًا أو فارغًا',
	'expiresat is required and must be a valid iso 8601 date-time': 'تاريخ انتهاء الصلاحية مطلوب ويجب أن يكون صالحًا',
	'only hospital staff can update donation status': 'تحديث حالة التبرع متاح لموظفي المستشفى فقط',
	'only hospital staff can record donations': 'تسجيل التبرعات متاح لموظفي المستشفى فقط',
	'only hospital staff can edit donation details': 'تعديل بيانات التبرع متاح لموظفي المستشفى فقط',
	'donation changed while the update was being processed': 'تغيّر التبرع أثناء معالجة التحديث',
	'donation updated successfully': 'تم تحديث التبرع بنجاح',
	'donation recorded as scheduled': 'تم تسجيل التبرع كمجدول',
	'could not record donation': 'تعذّر تسجيل التبرع',
	'could not retrieve donation': 'تعذّر جلب التبرع',
	'could not retrieve donations': 'تعذّر جلب التبرعات',
	'could not update donation': 'تعذّر تحديث التبرع',
	'could not update donation status': 'تعذّر تحديث حالة التبرع',

	// Generic
	'done successfully': 'تمت العملية بنجاح',
	'something went wrong': 'حدث خطأ ما',
	'something went wrong in server': 'حدث خطأ في الخادم',
	'something went wrong, please try again': 'حدث خطأ ما، يرجى المحاولة مرة أخرى',
	'the server returned an invalid response': 'أعاد الخادم استجابة غير صالحة',
};

const fieldNames: Record<string, string> = {
	firstName: 'الاسم الأول',
	lastName: 'اسم العائلة',
	email: 'البريد الإلكتروني',
	contactPhone: 'رقم الهاتف',
	name: 'الاسم',
	city: 'المدينة',
	patientName: 'اسم المريض',
};

const donationStatusAr: Record<string, string> = {
	SCHEDULED: 'مجدول',
	COLLECTED: 'مُجمّع',
	VERIFIED: 'موثّق',
	REJECTED: 'مرفوض',
	EXPIRED: 'منتهي الصلاحية',
	CANCELLED: 'ملغى',
};

/** Messages with values in them. */
const patterns: Array<[RegExp, (...groups: string[]) => string]> = [
	[
		/^request failed \((\d+)\)$/i,
		(status) => `فشل الطلب (${status})`,
	],
	[
		/^(\w+) must be a non-empty string$/,
		(field) => `حقل "${fieldNames[field] ?? field}" مطلوب`,
	],
	[
		/^Donors must wait (\d+) days between donations; this donor can donate again from (\S+)$/,
		(days, date) =>
			`يجب أن يمر ${days} يومًا بين التبرعات؛ يمكن لهذا المتبرع التبرع مجددًا اعتبارًا من ${date}`,
	],
	[
		/^Cannot change donation from (\w+) to (\w+)$/,
		(from, to) =>
			`لا يمكن تغيير حالة التبرع من "${donationStatusAr[from] ?? from}" إلى "${donationStatusAr[to] ?? to}"`,
	],
	[
		/^(Your account has been deactivated|Donor account suspended); (\d+) scheduled donations? (?:was|were) cancelled$/,
		(head, count) =>
			`${head.startsWith('Your') ? 'تم تعطيل حسابك' : 'تم إيقاف حساب المتبرع'}؛ تم إلغاء ${count} من التبرعات المجدولة`,
	],
	[/^Provide at least one of: (.+)$/, () => 'أدخل حقلًا واحدًا على الأقل لتعديله'],
];

function normalize(text: string) {
	return text.trim().replace(/[.!\s]+$/, '').toLowerCase();
}

/** Arabic for an API message, or null when it is not known. */
export function translateApiMessageAr(text: string): string | null {
	const known = exact[normalize(text)];
	if (known) return known;
	const trimmed = text.trim().replace(/[.!\s]+$/, '');
	for (const [pattern, render] of patterns) {
		const match = trimmed.match(pattern);
		if (match) return render(...match.slice(1));
	}
	return null;
}
