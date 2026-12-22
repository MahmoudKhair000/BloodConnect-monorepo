import {
	formatEnumLabel,
	getDonorNextEligibleDate,
	type BloodGroup,
	type Donor,
} from '@/lib/bloodconnect';
import { intlLocale, type Locale } from '@/i18n/config';
import { ar, arEnums } from '@/i18n/messages/ar';
import { translateApiMessageAr } from '@/i18n/apiMessages';

/** An English UI string; every key has an Arabic entry in messages/ar.ts. */
export type MessageKey = keyof typeof ar;
export type MessageVars = Record<string, string | number>;

const arMessages: Record<string, string> = ar;

function interpolate(template: string, vars?: MessageVars) {
	if (!vars) return template;
	return template.replace(/\{(\w+)\}/g, (match, name: string) =>
		name in vars ? String(vars[name]) : match,
	);
}

// Left-to-right isolate, so "A+" stays "A+" inside right-to-left text.
const isolateLtr = (text: string) => `\u2066${text}\u2069`;

export function createTranslator(locale: Locale) {
	const isArabic = locale === 'ar';
	const dateLocale = intlLocale(locale);

	/** Translates a UI string, filling `{name}` placeholders from `vars`. */
	function t(key: MessageKey, vars?: MessageVars) {
		return interpolate(isArabic ? ar[key] : key, vars);
	}

	/**
	 * Translates text that is only known at run time: API error/success
	 * messages and fallback errors kept in state. Unknown text is returned
	 * unchanged.
	 */
	function message(text: string) {
		if (!isArabic || !text) return text;
		return arMessages[text] ?? translateApiMessageAr(text) ?? text;
	}

	/** Label for an API enum value such as PENDING or RED_CELLS. */
	function enumLabel(value: string) {
		return isArabic
			? (arEnums[value] ?? formatEnumLabel(value))
			: formatEnumLabel(value);
	}

	/** "A+" style label; "Not provided" when missing. */
	function bloodGroup(group: BloodGroup | null | undefined) {
		if (!group) return t('Not provided');
		const label = group.replace('_POSITIVE', '+').replace('_NEGATIVE', '-');
		return isArabic ? isolateLtr(label) : label;
	}

	function dateTime(value: string | number | Date) {
		return new Date(value).toLocaleString(dateLocale);
	}

	function date(value: string | number | Date) {
		return new Date(value).toLocaleDateString(dateLocale);
	}

	/** Keeps left-to-right text (phone numbers, emails, ids) intact in Arabic. */
	function ltr(text: string) {
		return isArabic ? isolateLtr(text) : text;
	}

	/** "Donated recently · eligible again on <date>", or null when eligible. */
	function donationWaitLabel(donor: Pick<Donor, 'lastDonated'>) {
		const next = getDonorNextEligibleDate(donor);
		return next
			? t('Donated recently · eligible again on {date}', { date: date(next) })
			: null;
	}

	return {
		t,
		message,
		enumLabel,
		bloodGroup,
		dateTime,
		date,
		ltr,
		donationWaitLabel,
	};
}

export type Translator = ReturnType<typeof createTranslator>;
