import { Hono } from 'hono';
import { readDirectory, validatePath } from '../utils/io.ts';
import { requireAuth, type AuthEnv } from '../utils/requireAuth.ts';

const directoryRoutes = new Hono<AuthEnv>();

directoryRoutes.use(requireAuth);

directoryRoutes.get('/directory', async (c) => {
	const path = c.req.query('path');
	if (!path) return c.body(null, 400);

	try {
		validatePath(path);
	} catch (error) {
		console.error(`Error validating path ${path}:`, error);
		return c.body(null, 400);
	}
	console.log(`Fetching directories for path: ${path}`);
	const entries = await readDirectory(path).catch((error) => {
		console.error(`Error reading directories for path ${path}:`, error);
		return c.body(null, 500);
	});

	return c.json({
		entries
	});
});

directoryRoutes.get('/directory/info', (c) => {
	const path = c.req.query('path');
	if (!path) return c.body(null, 400);

	try {
		validatePath(path);
	} catch (error) {
		console.error(`Error validating path ${path}:`, error);
		return c.body(null, 400);
	}

	return c.json({
		path
	});
});

export default directoryRoutes;
