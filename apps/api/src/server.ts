import { assertValidEnv } from './config/env.js';

// Before the app loads: a missing or weak JWT secret stops the server here.
assertValidEnv();

const { default: app } = await import('./app.js');

const port = Number(process.env.PORT ?? 4000);

if (!Number.isInteger(port) || port < 1 || port > 65535) {
	throw new Error('PORT must be an integer between 1 and 65535');
}

app.listen(port, () => {
	console.log(`Server running on port ${port}`);
});
