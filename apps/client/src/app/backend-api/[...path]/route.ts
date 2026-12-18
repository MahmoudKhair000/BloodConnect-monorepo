import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';
import {
	SESSION_COOKIE,
	apiOrigin,
	isCrossSiteRequest,
	sessionCookieOptions,
	signInPaths,
} from '@/lib/session';

// Same-origin proxy to the Express API. It replaces the old next.config
// rewrite so the JWT can live in an httpOnly cookie:
// - every request gets `Authorization: Bearer <cookie>` added here, server-side;
// - sign-in responses have their token moved into the cookie and removed from
//   the body, so page scripts (and any injected script) never see it;
// - a 401 from the API clears the cookie.

type Context = { params: Promise<{ path: string[] }> };

const UNSAFE_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

/** Takes the JWT out of a sign-in response body (donor: data.token, staff: token). */
function extractToken(body: Record<string, unknown>) {
	const data = body.data as Record<string, unknown> | undefined;
	if (data && typeof data.token === 'string') {
		const { token, ...rest } = data;
		return { token, body: { ...body, data: rest } };
	}
	if (typeof body.token === 'string') {
		const { token, ...rest } = body;
		return { token, body: rest };
	}
	return { token: null, body };
}

async function proxy(request: NextRequest, { params }: Context) {
	const { path } = await params;
	const apiPath = path.map(encodeURIComponent).join('/');

	// Blocks cross-site writes (defence in depth on top of SameSite=Lax).
	if (UNSAFE_METHODS.has(request.method) && isCrossSiteRequest(request.headers)) {
		return NextResponse.json(
			{ ok: false, message: 'Cross-site request blocked' },
			{ status: 403 },
		);
	}

	const headers = new Headers();
	const contentType = request.headers.get('content-type');
	if (contentType) headers.set('content-type', contentType);
	headers.set('accept', 'application/json');
	const forwardedFor = request.headers.get('x-forwarded-for');
	if (forwardedFor) headers.set('x-forwarded-for', forwardedFor);
	const token = request.cookies.get(SESSION_COOKIE)?.value;
	if (token) headers.set('authorization', `Bearer ${token}`);

	let upstream: Response;
	try {
		upstream = await fetch(`${apiOrigin()}/${apiPath}${request.nextUrl.search}`, {
			method: request.method,
			headers,
			body: UNSAFE_METHODS.has(request.method)
				? await request.arrayBuffer()
				: undefined,
			cache: 'no-store',
			redirect: 'manual',
		});
	} catch {
		return NextResponse.json(
			{ ok: false, message: 'The BloodConnect API is not reachable' },
			{ status: 502 },
		);
	}

	const text = await upstream.text();
	const signIn = signInPaths[apiPath];

	// Sign-in: move the token into the httpOnly cookie.
	if (signIn && upstream.ok) {
		let parsed: Record<string, unknown> | null = null;
		try {
			parsed = JSON.parse(text) as Record<string, unknown>;
		} catch {
			parsed = null;
		}
		const extracted = parsed ? extractToken(parsed) : null;
		if (!extracted?.token) {
			return NextResponse.json(
				{ ok: false, message: 'The server did not return a session' },
				{ status: 502 },
			);
		}
		const response = NextResponse.json(extracted.body, { status: upstream.status });
		response.cookies.set(
			SESSION_COOKIE,
			extracted.token,
			sessionCookieOptions(signIn.maxAge),
		);
		return response;
	}

	const response = new NextResponse(text, {
		status: upstream.status,
		headers: {
			'content-type': upstream.headers.get('content-type') ?? 'application/json',
		},
	});
	// Expired, invalid or deleted session: drop the cookie.
	if (upstream.status === 401 && token) response.cookies.delete(SESSION_COOKIE);
	// Pass rate-limit headers through (RateLimit, RateLimit-Policy, Retry-After).
	for (const name of ['ratelimit', 'ratelimit-policy', 'retry-after']) {
		const value = upstream.headers.get(name);
		if (value) response.headers.set(name, value);
	}
	return response;
}

export const GET = proxy;
export const POST = proxy;
export const PUT = proxy;
export const PATCH = proxy;
export const DELETE = proxy;
