export const locales = ['en', 'ar'] as const;
export type Locale = (typeof locales)[number];
export type Direction = 'ltr' | 'rtl';

export const defaultLocale: Locale = 'en';

/** Cookie holding the chosen language. Read by the root layout so the server renders it. */
export const LOCALE_COOKIE = 'bc_locale';

export function isLocale(value: unknown): value is Locale {
	return value === 'en' || value === 'ar';
}

export function localeDirection(locale: Locale): Direction {
	return locale === 'ar' ? 'rtl' : 'ltr';
}

/**
 * BCP 47 tag for Intl date/number formatting. English keeps the browser's
 * own format (as before); Arabic uses Arabic month/day names with Latin
 * digits so dates match the numbers shown elsewhere.
 */
export function intlLocale(locale: Locale): string | undefined {
	return locale === 'ar' ? 'ar-EG-u-nu-latn' : undefined;
}

/**
 * Runs in <head> before first paint: sets <html lang/dir> from the cookie so
 * the page never paints in the wrong direction.
 */
export const localeBootScript = `(function(){try{var m=document.cookie.match(/(?:^|; )${LOCALE_COOKIE}=([^;]*)/);var l=m&&decodeURIComponent(m[1]);if(l==="ar"||l==="en"){var d=document.documentElement;d.lang=l;d.dir=l==="ar"?"rtl":"ltr"}}catch(e){}})()`;
