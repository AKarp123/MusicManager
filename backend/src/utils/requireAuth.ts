import type { MiddlewareHandler } from 'hono';
import { auth } from './auth.ts';

export type AuthEnv = {
	Variables: {
		session: NonNullable<Awaited<ReturnType<typeof auth.api.getSession>>>;
	};
};

export const requireAuth: MiddlewareHandler<AuthEnv> = async (c, next) => {
	const session = await auth.api.getSession({ headers: c.req.raw.headers });

	if (!session) {
		return c.json({ error: 'Authentication is required.' }, 401);
	}

	c.set('session', session);
	return next();
};
