import 'dotenv/config';

/** The only algorithm tokens are signed and verified with. */
export const JWT_ALGORITHM = 'HS256' as const;

/** HS256 needs a key of at least 256 bits: 32 characters at minimum. */
export const MIN_JWT_SECRET_LENGTH = 32;

/** Why a JWT secret is unusable, or null when it's fine. */
export const jwtSecretProblem = (secret: string | undefined): string | null => {
	if (!secret) return 'JWT_SECRET is not set';
	if (secret.length < MIN_JWT_SECRET_LENGTH) {
		return `JWT_SECRET must be at least ${MIN_JWT_SECRET_LENGTH} characters (it has ${secret.length})`;
	}
	return null;
};

/**
 * Checks the environment at startup and throws with every problem found, so
 * the server refuses to start instead of failing on the first sign-in.
 */
export const assertValidEnv = (env: NodeJS.ProcessEnv = process.env) => {
	const problems = [
		env.DATABASE_URL ? null : 'DATABASE_URL is not set',
		jwtSecretProblem(env.JWT_SECRET),
	].filter((problem): problem is string => problem !== null);
	if (problems.length > 0) {
		throw new Error(
			`Invalid configuration:\n  - ${problems.join('\n  - ')}\n`
				+ 'Generate a secret with: node -e "console.log(require(\'node:crypto\').randomBytes(48).toString(\'base64url\'))"',
		);
	}
};
