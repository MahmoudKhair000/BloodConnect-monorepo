const backendUrl = '/backend-api';

type ApiSuccess<T> = {
	ok: boolean;
	message: string;
	data?: T;
	token?: string;
	user?: unknown;
};

type ApiOptions = {
	method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
	body?: unknown;
	token?: string | null;
};

export async function apiRequest<T>(
	path: string,
	{ method = 'GET', body, token }: ApiOptions = {},
): Promise<T> {
	const headers = new Headers();
	const accessToken = token ?? getJWToken();

	if (body !== undefined) headers.set('Content-Type', 'application/json');
	if (accessToken) headers.set('Authorization', `Bearer ${accessToken}`);

	const response = await fetch(
		`${backendUrl.replace(/\/$/, '')}/${path.replace(/^\//, '')}`,
		{
			method,
			headers,
			body:
				body === undefined //
					? undefined
					: JSON.stringify(body),
		},
	);
	const result = (await response.json().catch(() => null)) as
		| ApiSuccess<T>
		| { message?: string }
		| null;

	if (!response.ok) {
		throw new Error(
			result && 'message' in result && result.message
				? result.message
				: `Request failed (${response.status})`,
		);
	}

	if (!result || !('ok' in result) || !result.ok) {
		throw new Error(
			result && 'message' in result && result.message
				? result.message
				: 'The server returned an invalid response.',
		);
	}

	return 'data' in result //
		? (result.data as T)
		: (result as T);
}

export function getJWToken() {
	return typeof window === 'undefined'
		? null
		: window.localStorage.getItem('token');
}

export function setJWToken(token: string) {
	window.localStorage.setItem('token', token);
}

export function delJWToken() {
	window.localStorage.removeItem('token');
	window.localStorage.removeItem('user');
}
