import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';
import { SESSION_COOKIE, isCrossSiteRequest } from '@/lib/session';

// POST /session/logout: clears the httpOnly session cookie. (JWTs are
// stateless, so the token itself stays valid until it expires; it just can no
// longer be sent from this browser.)
export async function POST(request: NextRequest) {
	if (isCrossSiteRequest(request.headers)) {
		return NextResponse.json({ ok: false, message: 'Cross-site request blocked' }, { status: 403 });
	}
	const response = NextResponse.json({ ok: true, message: 'Signed out' });
	response.cookies.delete(SESSION_COOKIE);
	return response;
}
