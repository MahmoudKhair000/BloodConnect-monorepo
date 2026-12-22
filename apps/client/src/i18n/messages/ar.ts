// Arabic UI strings, keyed by the English text shown in the code.
// `t('...')` only accepts keys listed here, so a new English string must get
// an Arabic entry before it type-checks. `{name}` placeholders are filled in
// by t(); keep them in the Arabic text.

export const ar = {
	// Brand and shared chrome
	'Saving lives together': 'معًا لإنقاذ الأرواح',
	'Switch to dark mode': 'التبديل إلى الوضع الداكن',
	'Switch to light mode': 'التبديل إلى الوضع الفاتح',
	'Back to home': 'العودة إلى الرئيسية',
	'Close dialog': 'إغلاق النافذة',
	'Loading...': 'جارٍ التحميل...',
	'Restoring your session...': 'جارٍ استعادة جلستك...',
	'Sign in to continue': 'سجّل الدخول للمتابعة',
	'This workspace requires an active donor account.':
		'تتطلب مساحة العمل هذه حساب متبرع نشطًا.',
	'This workspace requires an active hospital staff account.':
		'تتطلب مساحة العمل هذه حساب موظف مستشفى نشطًا.',
	'Continue to sign in': 'متابعة لتسجيل الدخول',

	// Dashboard shell and navigation
	'Donor Portal': 'بوابة المتبرع',
	'Donor workspace': 'مساحة عمل المتبرع',
	'Hospital Operations': 'عمليات المستشفى',
	'Staff workspace': 'مساحة عمل الموظفين',
	'Hospital portal': 'بوابة المستشفى',
	'Donor portal': 'بوابة المتبرع',
	Overview: 'نظرة عامة',
	Requisitions: 'الطلبات',
	'Request candidates': 'الطلبات المرشحة',
	Inventory: 'المخزون',
	Donations: 'التبرعات',
	Donors: 'المتبرعون',
	'Hospital profile': 'ملف المستشفى',
	Staff: 'الموظفون',
	'Blood requests': 'طلبات الدم',
	'Donation history': 'سجل التبرعات',
	Profile: 'الملف الشخصي',
	'Only hospital administrators can access staff management':
		'إدارة الموظفين متاحة لمسؤولي المستشفى فقط',
	'Close navigation': 'إغلاق القائمة',
	'Close navigation overlay': 'إغلاق خلفية القائمة',
	'Open navigation': 'فتح القائمة',
	'Primary navigation': 'التنقل الرئيسي',
	'Signed out': 'غير مسجّل الدخول',
	'Donor account': 'حساب متبرع',
	'Sign out': 'تسجيل الخروج',

	// Home page
	'Donor sign in': 'دخول المتبرعين',
	'Hospital staff': 'موظفو المستشفى',
	'A simpler way to connect': 'طريقة أبسط للتواصل',
	'Bring blood donors and hospitals': 'نجمع بين المتبرعين بالدم والمستشفيات',
	'together.': 'في مكان واحد.',
	"Create a donor account, browse blood requests, or sign in as hospital staff to manage your hospital's requests.":
		'أنشئ حساب متبرع، وتصفّح طلبات الدم، أو سجّل الدخول كموظف في المستشفى لإدارة طلبات مستشفاك.',
	'Become a donor': 'كن متبرعًا',
	'Donor accounts': 'حسابات المتبرعين',
	'Register or sign in and review your account details.':
		'سجّل حسابًا جديدًا أو سجّل الدخول وراجع بيانات حسابك.',
	'Create donor account': 'إنشاء حساب متبرع',
	'View open requests for your recorded blood group.':
		'اطّلع على الطلبات المفتوحة لفصيلة دمك المسجلة.',
	'Hospital workspace': 'مساحة عمل المستشفى',
	'Create and track blood requests for your hospital.':
		'أنشئ طلبات الدم لمستشفاك وتابعها.',
	'Staff sign in': 'دخول الموظفين',
	'Request matching uses blood group compatibility and separately fetched donors. Staff can also manage inventory, status transitions, donations, and verifier reviews through the API.':
		'تعتمد مطابقة الطلبات على توافق فصائل الدم وبيانات المتبرعين. ويمكن للموظفين أيضًا إدارة المخزون وتغيير الحالات والتبرعات ومراجعات التوثيق عبر واجهة البرمجة.',

	// Sign-in and registration
	'Create your donor account': 'أنشئ حساب المتبرع الخاص بك',
	'Welcome back': 'مرحبًا بعودتك',
	'Enter your contact details to join BloodConnect.':
		'أدخل بيانات التواصل الخاصة بك للانضمام إلى BloodConnect.',
	'Sign in to your donor portal.': 'سجّل الدخول إلى بوابة المتبرع.',
	'Sign in to your staff portal.': 'سجّل الدخول إلى بوابة الموظفين.',
	'You deactivated this account. Reactivate it to sign in again. Donations cancelled when you deactivated are not restored.':
		'لقد عطّلت هذا الحساب. أعد تفعيله لتسجيل الدخول مجددًا. التبرعات التي أُلغيت عند التعطيل لن تُستعاد.',
	'Reactivating...': 'جارٍ إعادة التفعيل...',
	'Reactivate my account': 'إعادة تفعيل حسابي',
	'Sign in': 'تسجيل الدخول',
	'First name': 'الاسم الأول',
	'Last name': 'اسم العائلة',
	'Email address': 'البريد الإلكتروني',
	'Phone number': 'رقم الهاتف',
	'Blood group (optional)': 'فصيلة الدم (اختياري)',
	"I don't know": 'لا أعرف',
	Password: 'كلمة المرور',
	'Your password is sent securely to the API and is never stored in this browser.':
		'تُرسل كلمة المرور بأمان إلى الخادم ولا تُحفظ أبدًا في هذا المتصفح.',
	'Please wait...': 'يرجى الانتظار...',
	'Create account': 'إنشاء الحساب',
	'Already registered?': 'لديك حساب بالفعل؟',
	'New to BloodConnect?': 'جديد على BloodConnect؟',
	'Are you a donor?': 'هل أنت متبرع؟',
	'Create an account': 'أنشئ حسابًا',

	// Common labels and actions
	Request: 'الطلب',
	Patient: 'المريض',
	'Blood group': 'فصيلة الدم',
	Units: 'الوحدات',
	'Required by': 'مطلوب قبل',
	Status: 'الحالة',
	Component: 'المكوّن',
	Hospital: 'المستشفى',
	Date: 'التاريخ',
	Donor: 'المتبرع',
	Name: 'الاسم',
	Email: 'البريد الإلكتروني',
	Phone: 'الهاتف',
	Role: 'الدور',
	Actions: 'الإجراءات',
	Available: 'المتاح',
	Reserved: 'المحجوز',
	Expires: 'تنتهي الصلاحية',
	'Expires at': 'تاريخ انتهاء الصلاحية',
	Unknown: 'غير معروف',
	'Not provided': 'غير محددة',
	'Not set': 'غير محدد',
	'No deadline': 'بلا موعد نهائي',
	Cancel: 'إلغاء',
	Manage: 'إدارة',
	View: 'عرض',
	Edit: 'تعديل',
	Collect: 'تجميع',
	Verify: 'توثيق',
	Reject: 'رفض',
	Activate: 'تفعيل',
	Suspend: 'إيقاف',
	Reactivate: 'إعادة تفعيل',
	You: 'أنت',
	Selected: 'محدد',
	'Saving...': 'جارٍ الحفظ...',
	'Creating...': 'جارٍ الإنشاء...',
	'Adding...': 'جارٍ الإضافة...',
	'Updating...': 'جارٍ التحديث...',
	'Request {id}': 'الطلب {id}',
	'Updated {date}': 'آخر تحديث {date}',
	'Needed by {date}': 'مطلوب قبل {date}',
	'{count} unit': '{count} وحدة',
	'{count} units': '{count} وحدات',
	'{count} unit(s)': '{count} وحدة',
	'{count} requested units': 'الوحدات المطلوبة: {count}',
	'Filter by status': 'تصفية حسب الحالة',
	'All statuses': 'كل الحالات',
	'Last updated (newest)': 'آخر تحديث (الأحدث)',
	'Last updated (oldest)': 'آخر تحديث (الأقدم)',
	'Status (A–Z)': 'الحالة (تصاعدي)',
	'Status (Z–A)': 'الحالة (تنازلي)',
	'Donated recently · eligible again on {date}':
		'تبرّع مؤخرًا · يمكنه التبرع مجددًا في {date}',

	// Blood request form
	'Create blood request': 'إنشاء طلب دم',
	'The API will create a request in the pending state.':
		'سيُنشأ الطلب بحالة "قيد الانتظار".',
	'Patient name': 'اسم المريض',
	'Select blood group': 'اختر فصيلة الدم',
	'Select component': 'اختر المكوّن',
	'Required by (optional)': 'مطلوب قبل (اختياري)',
	'Create request': 'إنشاء الطلب',

	// Donor overview
	'Loading blood requests...': 'جارٍ تحميل طلبات الدم...',
	'Welcome, {name}': 'مرحبًا، {name}',
	'Blood group: {group}': 'فصيلة الدم: {group}',
	'View blood requests': 'عرض طلبات الدم',
	'Open requests': 'الطلبات المفتوحة',
	'Across all blood groups': 'لجميع فصائل الدم',
	'Matching your blood group': 'المطابقة لفصيلة دمك',
	'Currently pending': 'قيد الانتظار حاليًا',
	'Requests matching your blood group': 'الطلبات المطابقة لفصيلة دمك',
	'Matches use blood group only. Scheduling a donation leaves the request pending until the hospital verifies the required units.':
		'تعتمد المطابقة على فصيلة الدم فقط. تظل حالة الطلب "قيد الانتظار" بعد جدولة التبرع حتى يوثّق المستشفى الوحدات المطلوبة.',
	'No open requests currently match your blood group.':
		'لا توجد حاليًا طلبات مفتوحة مطابقة لفصيلة دمك.',

	// Donor history
	'Loading donation history...': 'جارٍ تحميل سجل التبرعات...',
	'Donation records associated with your account':
		'سجلات التبرع المرتبطة بحسابك',
	'No donation records have been created for your account.':
		'لم يتم تسجيل أي تبرعات لحسابك بعد.',

	// Donor blood requests
	'Loading matching requests...': 'جارٍ تحميل الطلبات المطابقة...',
	'Open requests matching {group}': 'الطلبات المفتوحة المطابقة لفصيلة {group}',
	'Add your blood group to your donor account to see matching requests.':
		'أضف فصيلة دمك إلى حسابك لعرض الطلبات المطابقة.',
	'Scheduling...': 'جارٍ الجدولة...',
	'Donation scheduled': 'تمت جدولة التبرع',
	'Schedule donation': 'جدولة التبرع',
	'There are no open requests for your blood group.':
		'لا توجد طلبات مفتوحة لفصيلة دمك.',

	// Donor profile
	'Loading donor profile...': 'جارٍ تحميل ملف المتبرع...',
	'Donor profile': 'ملف المتبرع',
	'Account details from your donor record': 'بيانات الحساب من سجل المتبرع الخاص بك',
	'Profile updated.': 'تم تحديث الملف الشخصي.',
	'Verified by hospital staff. Contact the hospital to change it.':
		'وثّقها موظفو المستشفى. تواصل مع المستشفى لتغييرها.',
	'Account status': 'حالة الحساب',
	Verification: 'التوثيق',
	'Save profile': 'حفظ الملف',
	'Deactivate account': 'تعطيل الحساب',
	'Pause your donor account. Hospitals will stop matching you, and any scheduled donations will be cancelled. You can reactivate it any time by signing in again.':
		'أوقف حساب المتبرع مؤقتًا. ستتوقف المستشفيات عن مطابقتك، وستُلغى أي تبرعات مجدولة. يمكنك إعادة تفعيله في أي وقت بتسجيل الدخول مجددًا.',
	'Deactivate my account': 'تعطيل حسابي',
	'Deactivate your account?': 'تعطيل حسابك؟',
	'You will be signed out. Your scheduled donations will be cancelled and are not restored when you reactivate.':
		'سيتم تسجيل خروجك. ستُلغى تبرعاتك المجدولة ولن تُستعاد عند إعادة التفعيل.',
	'Keep my account': 'الإبقاء على حسابي',
	'Deactivating...': 'جارٍ التعطيل...',
	Deactivate: 'تعطيل',

	// Hospital overview
	'Loading your hospital requests...': 'جارٍ تحميل طلبات مستشفاك...',
	'Requests associated with your staff account': 'الطلبات المرتبطة بحساب الموظف الخاص بك',
	'New request': 'طلب جديد',
	'All requests': 'كل الطلبات',
	'For this hospital': 'لهذا المستشفى',
	Pending: 'قيد الانتظار',
	'Open for eligible donors': 'مفتوحة للمتبرعين المؤهلين',
	Fulfilled: 'مُلبّاة',
	'Verified donations complete': 'اكتملت التبرعات الموثّقة',
	Cancelled: 'ملغاة',
	'Closed without fulfillment': 'أُغلقت دون تلبية',
	'Recent blood requests': 'أحدث طلبات الدم',
	'Live data from the requests API': 'بيانات مباشرة من خدمة الطلبات',
	'No blood requests have been created for this hospital yet.':
		'لم يتم إنشاء أي طلبات دم لهذا المستشفى بعد.',

	// Hospital profile
	'Loading hospital profile...': 'جارٍ تحميل ملف المستشفى...',
	'Organization details used when creating blood requests':
		'بيانات المؤسسة المستخدمة عند إنشاء طلبات الدم',
	'Only hospital administrators can edit these details.':
		'تعديل هذه البيانات متاح لمسؤولي المستشفى فقط.',
	'Hospital details updated.': 'تم تحديث بيانات المستشفى.',
	'Hospital name': 'اسم المستشفى',
	City: 'المدينة',
	'Contact phone': 'هاتف التواصل',

	// Inventory
	'Loading inventory...': 'جارٍ تحميل المخزون...',
	'Blood inventory': 'مخزون الدم',
	'Available and reserved units by blood group and component':
		'الوحدات المتاحة والمحجوزة حسب فصيلة الدم والمكوّن',
	'Filter by blood group': 'تصفية حسب فصيلة الدم',
	'All blood groups': 'كل الفصائل',
	'Filter by component': 'تصفية حسب المكوّن',
	'All components': 'كل المكوّنات',
	'No inventory rows match these filters.': 'لا توجد بنود مخزون تطابق هذه التصفية.',
	'No inventory rows are available.': 'لا توجد بنود مخزون متاحة.',
	'Manage {group} {component}': 'إدارة {component} {group}',
	'Available: {available} unit(s) · Reserved: {reserved} unit(s)':
		'المتاح: {available} وحدة · المحجوز: {reserved} وحدة',
	Operation: 'العملية',
	'Save adjustment': 'حفظ التعديل',
	'Inventory was adjusted, but the updated stock list could not be loaded: {error}':
		'تم تعديل المخزون، لكن تعذّر تحميل قائمة المخزون المحدّثة: {error}',

	// Request candidates (matching)
	'Loading requests and inventory...': 'جارٍ تحميل الطلبات والمخزون...',
	'Pending requests with insufficient matching inventory':
		'طلبات قيد الانتظار لا يكفيها المخزون المطابق',
	'Find matching donors': 'البحث عن متبرعين مطابقين',
	'No pending requests with insufficient matching inventory.':
		'لا توجد طلبات قيد الانتظار ينقصها مخزون مطابق.',
	'Select a request to view active, verified donors with a matching blood group and schedule a donation linked to that request.':
		'اختر طلبًا لعرض المتبرعين النشطين الموثّقين ذوي فصيلة الدم المطابقة، وجدولة تبرع مرتبط بهذا الطلب.',
	'Matching donors for {name}': 'المتبرعون المطابقون لـ {name}',
	'Loading matching donors...': 'جارٍ تحميل المتبرعين المطابقين...',
	'Not eligible yet': 'غير مؤهل بعد',
	'Select donor': 'اختيار المتبرع',
	"No active, verified donors match this request's blood group.":
		'لا يوجد متبرعون نشطون موثّقون يطابقون فصيلة دم هذا الطلب.',
	'Schedule donation for {name}': 'جدولة تبرع لـ {name}',
	'Create scheduled donation': 'إنشاء تبرع مجدول',

	// Staff
	'Staff records associated with your hospital': 'سجلات الموظفين المرتبطة بمستشفاك',
	'Add staff': 'إضافة موظف',
	'Loading staff...': 'جارٍ تحميل الموظفين...',
	'Add staff member': 'إضافة الموظف',
	'No staff records were returned for this hospital.':
		'لا توجد سجلات موظفين لهذا المستشفى.',
	'Role for {name}': 'دور {name}',
	Coordinator: 'منسق',
	'Medical verifier': 'مراجع طبي',
	'Hospital admin': 'مسؤول المستشفى',

	// Donor management
	'Loading donors...': 'جارٍ تحميل المتبرعين...',
	'Donor management': 'إدارة المتبرعين',
	'Review pending registrations and view all other donors':
		'راجع التسجيلات المعلّقة واطّلع على باقي المتبرعين',
	'{name} was suspended.': 'تم إيقاف {name}.',
	'{name} was suspended, and 1 scheduled donation was cancelled.':
		'تم إيقاف {name}، وأُلغي تبرع مجدول واحد.',
	'{name} was suspended, and {count} scheduled donations were cancelled.':
		'تم إيقاف {name}، وأُلغيت {count} من التبرعات المجدولة.',
	'Search donors': 'البحث عن متبرعين',
	'Name, email, phone, blood group or status':
		'الاسم أو البريد أو الهاتف أو فصيلة الدم أو الحالة',
	'Sort donors': 'ترتيب المتبرعين',
	'Pending registrations': 'تسجيلات بانتظار المراجعة',
	'1 donor awaiting review': 'متبرع واحد بانتظار المراجعة',
	'{count} donors awaiting review': 'متبرعون بانتظار المراجعة: {count}',
	'Only medical verifiers or hospital administrators can review donor registrations.':
		'مراجعة تسجيلات المتبرعين متاحة للمراجعين الطبيين ومسؤولي المستشفى فقط.',
	'No pending donors match your search.': 'لا يوجد متبرعون معلّقون يطابقون بحثك.',
	'No donor registrations are waiting for review.':
		'لا توجد تسجيلات متبرعين بانتظار المراجعة.',
	'Other donors': 'باقي المتبرعين',
	'1 donor': 'متبرع واحد',
	'{count} donors': 'المتبرعون: {count}',
	'Account suspended': 'الحساب موقوف',
	'Account inactive': 'الحساب غير نشط',
	'No other donors match your search.': 'لا يوجد متبرعون آخرون يطابقون بحثك.',
	'No other donors to show.': 'لا يوجد متبرعون آخرون لعرضهم.',
	'No verified donors to show.': 'لا يوجد متبرعون موثّقون لعرضهم.',
	'No rejected donors to show.': 'لا يوجد متبرعون مرفوضون لعرضهم.',
	'Suspend {name}?': 'إيقاف {name}؟',
	'The donor is signed out everywhere and can no longer sign in. Their scheduled donations are cancelled. Only a hospital administrator can lift the suspension.':
		'سيتم تسجيل خروج المتبرع من كل الأجهزة ولن يتمكن من تسجيل الدخول. ستُلغى تبرعاته المجدولة. ولا يمكن رفع الإيقاف إلا لمسؤول المستشفى.',
	'Suspending...': 'جارٍ الإيقاف...',
	'Suspend donor': 'إيقاف المتبرع',
	'Verify {name}': 'توثيق {name}',
	"Confirm or update the donor's blood group before verification.":
		'أكّد فصيلة دم المتبرع أو حدّثها قبل التوثيق.',
	'Verifying...': 'جارٍ التوثيق...',
	'Save and verify': 'حفظ وتوثيق',

	// Donations
	'Loading donations...': 'جارٍ تحميل التبرعات...',
	'Schedule and process standalone or request-linked donations':
		'جدولة ومعالجة التبرعات المستقلة أو المرتبطة بطلبات',
	'Record donation': 'تسجيل تبرع',
	'Search donations': 'البحث في التبرعات',
	'Donor, blood group, component or status': 'المتبرع أو فصيلة الدم أو المكوّن أو الحالة',
	'Schedule a donation and optionally link it to an active blood request.':
		'جدوِل تبرعًا واربطه اختياريًا بطلب دم نشط.',
	'Search verified donors by name': 'البحث عن المتبرعين الموثّقين بالاسم',
	'Enter a donor name': 'أدخل اسم المتبرع',
	'Select {name}': 'اختيار {name}',
	'No donors match that name.': 'لا يوجد متبرعون بهذا الاسم.',
	'No donors with a verified blood group are available.':
		'لا يوجد متبرعون بفصيلة دم موثّقة.',
	'Link to a blood request (optional)': 'الربط بطلب دم (اختياري)',
	'No linked request - general donation': 'بدون طلب مرتبط - تبرع عام',
	'Leave this unlinked to record a scheduled donation that is not for a specific request. Request options are limited to active requests compatible with the selected donor for each component.':
		'اتركه دون ربط لتسجيل تبرع مجدول غير مخصص لطلب معيّن. تقتصر الخيارات على الطلبات النشطة المتوافقة مع المتبرع المختار لكل مكوّن.',
	'Select a component': 'اختر مكوّنًا',
	'Recording...': 'جارٍ التسجيل...',
	'Record scheduled donation': 'تسجيل تبرع مجدول',
	'Select {component} for this linked request.':
		'اختر "{component}" لهذا الطلب المرتبط.',
	'Scheduled donations': 'التبرعات المجدولة',
	'Collected donations': 'التبرعات المُجمّعة',
	'Verified and rejected donations': 'التبرعات الموثّقة والمرفوضة',
	'Expired and cancelled donations': 'التبرعات المنتهية والملغاة',
	'No scheduled donations match your search.': 'لا توجد تبرعات مجدولة تطابق بحثك.',
	'No scheduled donations for this hospital.': 'لا توجد تبرعات مجدولة لهذا المستشفى.',
	'No collected donations match your search.': 'لا توجد تبرعات مُجمّعة تطابق بحثك.',
	'No collected donations for this hospital.': 'لا توجد تبرعات مُجمّعة لهذا المستشفى.',
	'No verified and rejected donations match your search.':
		'لا توجد تبرعات موثّقة أو مرفوضة تطابق بحثك.',
	'No verified and rejected donations for this hospital.':
		'لا توجد تبرعات موثّقة أو مرفوضة لهذا المستشفى.',
	'No verified donations for this hospital.': 'لا توجد تبرعات موثّقة لهذا المستشفى.',
	'No rejected donations for this hospital.': 'لا توجد تبرعات مرفوضة لهذا المستشفى.',
	'No expired and cancelled donations match your search.':
		'لا توجد تبرعات منتهية أو ملغاة تطابق بحثك.',
	'No expired and cancelled donations for this hospital.':
		'لا توجد تبرعات منتهية أو ملغاة لهذا المستشفى.',
	'1 donation': 'تبرع واحد',
	'{count} donations': 'التبرعات: {count}',
	'Sort donations': 'ترتيب التبرعات',
	'Expires: {date}': 'تنتهي الصلاحية: {date}',
	'Save changes': 'حفظ التغييرات',
	'Expiration date (soonest)': 'تاريخ انتهاء الصلاحية (الأقرب)',
	'Expiration date (latest)': 'تاريخ انتهاء الصلاحية (الأبعد)',

	// Hospital blood requests
	'Requests recorded for your hospital': 'الطلبات المسجلة لمستشفاك',
	'Requests stay pending while donations are collected and verified. Fulfillment requires available matching inventory; verified donations are added to stock.':
		'تبقى الطلبات "قيد الانتظار" أثناء تجميع التبرعات وتوثيقها. تتطلب التلبية مخزونًا مطابقًا متاحًا، وتُضاف التبرعات الموثّقة إلى المخزون.',
	'New blood request': 'طلب دم جديد',
	'Enter the patient’s blood group, component, and required units.':
		'أدخل فصيلة دم المريض والمكوّن والوحدات المطلوبة.',
	'Pending requests': 'الطلبات قيد الانتظار',
	'1 request awaiting fulfillment': 'طلب واحد بانتظار التلبية',
	'{count} requests awaiting fulfillment': 'طلبات بانتظار التلبية: {count}',
	'Sort pending requests': 'ترتيب الطلبات قيد الانتظار',
	'Required by (soonest)': 'مطلوب قبل (الأقرب)',
	'Patient name (A-Z)': 'اسم المريض (أبجديًا)',
	'Units (highest)': 'الوحدات (الأعلى)',
	'Units (lowest)': 'الوحدات (الأقل)',
	'No pending requests to show.': 'لا توجد طلبات قيد الانتظار لعرضها.',
	'Fulfilled and cancelled requests': 'الطلبات المُلبّاة والملغاة',
	'1 request': 'طلب واحد',
	'{count} requests': 'الطلبات: {count}',
	'All closed statuses': 'كل الحالات المغلقة',
	'Sort closed requests': 'ترتيب الطلبات المغلقة',
	'No fulfilled or cancelled requests to show.':
		'لا توجد طلبات مُلبّاة أو ملغاة لعرضها.',
	'No fulfilled requests to show.': 'لا توجد طلبات مُلبّاة لعرضها.',
	'No cancelled requests to show.': 'لا توجد طلبات ملغاة لعرضها.',
	'Manage request · {name}': 'إدارة الطلب · {name}',
	'Request fulfilled': 'تمت تلبية الطلب',
	'Fulfillment coverage': 'نسبة التغطية',
	'Fulfilled at {date}': 'تمت التلبية في {date}',
	'{available} matching inventory units of {required} required':
		'{available} وحدة مطابقة في المخزون من أصل {required} مطلوبة',
	'{percent}% fulfilled': 'تمت التلبية {percent}%',
	'{percent}% covered': 'التغطية {percent}%',
	'Loading matching inventory...': 'جارٍ تحميل المخزون المطابق...',
	'{available} available {component} units in matching stock. Verified donations are included in inventory, and the requested units will be deducted when fulfilled.':
		'{available} وحدة متاحة من {component} في المخزون المطابق. التبرعات الموثّقة محتسبة ضمن المخزون، وستُخصم الوحدات المطلوبة عند التلبية.',
	'Request fulfillment': 'تلبية الطلب',
	'Stop editing request': 'إيقاف تعديل الطلب',
	'Edit request': 'تعديل الطلب',
	'Matching available inventory must cover the requested units':
		'يجب أن يغطي المخزون المطابق المتاح الوحدات المطلوبة',
	'Mark fulfilled': 'تعيين كمُلبّى',
	'Cancel request': 'إلغاء الطلب',
	'Save request': 'حفظ الطلب',
	'Linked donations': 'التبرعات المرتبطة',
	'Collect and verify donations here to update request progress.':
		'جمّع التبرعات ووثّقها هنا لتحديث تقدّم الطلب.',
	'{count} total': 'الإجمالي: {count}',
	'Close form': 'إغلاق النموذج',
	'Add donation': 'إضافة تبرع',
	'Loading eligible donors...': 'جارٍ تحميل المتبرعين المؤهلين...',
	'Verified donor': 'متبرع موثّق',
	'Select an eligible donor': 'اختر متبرعًا مؤهلًا',
	'Creates a scheduled donation linked to this request.':
		'يُنشئ تبرعًا مجدولًا مرتبطًا بهذا الطلب.',
	'No active verified donors with a matching blood group are available.':
		'لا يوجد متبرعون نشطون موثّقون بفصيلة دم مطابقة.',
	'Loading linked donations...': 'جارٍ تحميل التبرعات المرتبطة...',
	'Close edit': 'إغلاق التعديل',
	'Save donation': 'حفظ التبرع',
	'No donations are linked to this request yet.':
		'لا توجد تبرعات مرتبطة بهذا الطلب بعد.',
	'Request fulfilled, but inventory could not be refreshed: {error}':
		'تمت تلبية الطلب، لكن تعذّر تحديث المخزون: {error}',
	'Donation verified, but inventory could not be refreshed: {error}':
		'تم توثيق التبرع، لكن تعذّر تحديث المخزون: {error}',
	'unknown inventory refresh error': 'خطأ غير معروف أثناء تحديث المخزون',

	// Messages set at run time (shown through message() / ErrorState)
	'Account created. You can now sign in.': 'تم إنشاء الحساب. يمكنك الآن تسجيل الدخول.',
	'Your donation has been scheduled.': 'تمت جدولة تبرعك.',
	'Inventory adjusted.': 'تم تعديل المخزون.',
	'Staff member created.': 'تمت إضافة الموظف.',
	'Scheduled donation created and linked to the request.':
		'تم إنشاء التبرع المجدول وربطه بالطلب.',
	'The request failed.': 'فشل الطلب.',
	'The server did not return a user session.': 'لم يُرجع الخادم جلسة مستخدم.',
	'The server returned a user without an account ID.':
		'أرجع الخادم مستخدمًا بدون معرّف حساب.',
	'Enter a positive whole number of units and choose an expiration date.':
		'أدخل عددًا صحيحًا موجبًا من الوحدات واختر تاريخ انتهاء الصلاحية.',
	'Expiration date must be in the future.': 'يجب أن يكون تاريخ انتهاء الصلاحية في المستقبل.',
	'Select a blood component.': 'اختر مكوّن الدم.',
	'Select a donor and component, enter a positive whole number of units, and choose an expiration date.':
		'اختر المتبرع والمكوّن، وأدخل عددًا صحيحًا موجبًا من الوحدات، واختر تاريخ انتهاء الصلاحية.',
	'Select a verified donor and component, enter a positive whole number of units, and choose an expiration date.':
		'اختر متبرعًا موثّقًا ومكوّنًا، وأدخل عددًا صحيحًا موجبًا من الوحدات، واختر تاريخ انتهاء الصلاحية.',
	'Could not accept this request.': 'تعذّر قبول هذا الطلب.',
	'Could not add donation.': 'تعذّرت إضافة التبرع.',
	'Could not adjust inventory.': 'تعذّر تعديل المخزون.',
	'Could not complete donor verification.': 'تعذّر إتمام توثيق المتبرع.',
	'Could not complete registration review.': 'تعذّر إتمام مراجعة التسجيل.',
	'Could not create request.': 'تعذّر إنشاء الطلب.',
	'Could not create staff.': 'تعذّرت إضافة الموظف.',
	'Could not create the scheduled donation.': 'تعذّر إنشاء التبرع المجدول.',
	'Could not deactivate your account.': 'تعذّر تعطيل حسابك.',
	'Could not edit donation.': 'تعذّر تعديل التبرع.',
	'Could not edit request.': 'تعذّر تعديل الطلب.',
	'Could not load blood requests.': 'تعذّر تحميل طلبات الدم.',
	'Could not load donation history.': 'تعذّر تحميل سجل التبرعات.',
	'Could not load donations for this request.': 'تعذّر تحميل تبرعات هذا الطلب.',
	'Could not load donations.': 'تعذّر تحميل التبرعات.',
	'Could not load donor profile.': 'تعذّر تحميل ملف المتبرع.',
	'Could not load donor registrations.': 'تعذّر تحميل تسجيلات المتبرعين.',
	'Could not load donors.': 'تعذّر تحميل المتبرعين.',
	'Could not load hospital details.': 'تعذّر تحميل بيانات المستشفى.',
	'Could not load hospital inventory.': 'تعذّر تحميل مخزون المستشفى.',
	'Could not load hospital profile.': 'تعذّر تحميل ملف المستشفى.',
	'Could not load inventory.': 'تعذّر تحميل المخزون.',
	'Could not load matching donors.': 'تعذّر تحميل المتبرعين المطابقين.',
	'Could not load staff.': 'تعذّر تحميل الموظفين.',
	'Could not load your scheduled donations.': 'تعذّر تحميل تبرعاتك المجدولة.',
	'Could not reactivate the account.': 'تعذّرت إعادة تفعيل الحساب.',
	'Could not reactivate the donor.': 'تعذّرت إعادة تفعيل المتبرع.',
	'Could not record donation.': 'تعذّر تسجيل التبرع.',
	'Could not suspend the donor.': 'تعذّر إيقاف المتبرع.',
	'Could not update donation status.': 'تعذّر تحديث حالة التبرع.',
	'Could not update donation.': 'تعذّر تحديث التبرع.',
	'Could not update donor profile.': 'تعذّر تحديث ملف المتبرع.',
	'Could not update hospital profile.': 'تعذّر تحديث ملف المستشفى.',
	'Could not update request.': 'تعذّر تحديث الطلب.',
	'Could not update staff role.': 'تعذّر تحديث دور الموظف.',
	'Could not update staff status.': 'تعذّر تحديث حالة الموظف.',
} as const satisfies Record<string, string>;

/** Labels for API enum values (statuses, roles, components, operations). */
export const arEnums: Record<string, string> = {
	// Blood request status
	PENDING: 'قيد الانتظار',
	FULFILLED: 'مُلبّى',
	CANCELLED: 'ملغى',
	// Account status
	ACTIVE: 'نشط',
	INACTIVE: 'غير نشط',
	SUSPENDED: 'موقوف',
	// Staff roles
	COORDINATOR: 'منسق',
	MEDICAL_VERIFIER: 'مراجع طبي',
	HOSPITAL_ADMIN: 'مسؤول المستشفى',
	// Verification / donation status
	VERIFIED: 'موثّق',
	REJECTED: 'مرفوض',
	SCHEDULED: 'مجدول',
	COLLECTED: 'مُجمّع',
	EXPIRED: 'منتهي الصلاحية',
	// Blood components
	WHOLE_BLOOD: 'دم كامل',
	RED_CELLS: 'خلايا دم حمراء',
	PLATELETS: 'صفائح دموية',
	PLASMA: 'بلازما',
	// Inventory operations
	ADD: 'إضافة',
	REMOVE: 'سحب',
	RESERVE: 'حجز',
	RELEASE: 'إلغاء الحجز',
};
