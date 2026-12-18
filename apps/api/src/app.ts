import express, { type Express } from 'express';
import swaggerUi from 'swagger-ui-express';
import openApiDocument from './config/openapi.js';
//
import requestRouter from './routes/blood-request.routes.js';
import donorRouter from './routes/donor.routes.js';
import donationRouter from './routes/donation.routes.js';
import hospitalRouter from './routes/hospital.routes.js';
import staffRouter from './routes/staff.routes.js';
import meRouter from './routes/me.routes.js';
import { errorHandler, notFound } from './middlewares/error.middleware.js';
const app: Express = express();

// Requests normally arrive through the Next.js /backend-api proxy (same host
// or the private Docker network). Trust X-Forwarded-For only from loopback and
// private addresses, so rate limits see the real client IP while a direct
// request from the internet cannot spoof one.
app.set('trust proxy', 'loopback, linklocal, uniquelocal');

// app.get('/', (_req, res) => {
// 	res.json({ message: 'BloodConnect API is running' });
// });

// app.use(
// 	cors({
// 		origin: '*',
// 		// origin: ['http://localhost:3000'],
// 		methods: ['GET', 'HEAD', 'PUT', 'PATCH', 'POST', 'DELETE'],
// 		allowedHeaders: ['Content-Type', 'Authorization'],
// 		// credentials: true,
// 	}),
// );

app.use(express.json());

app.get('/openapi.json', (_req, res) => {
	res.json(openApiDocument);
});
app.use(
	'/docs',
	swaggerUi.serve,
	swaggerUi.setup(openApiDocument, {
		customSiteTitle: 'BloodConnect API Documentation',
	}),
);

app.use('/staff', staffRouter);
app.use('/donors', donorRouter);
app.use('/requests', requestRouter);
app.use('/hospitals', hospitalRouter);
app.use('/donations', donationRouter);
app.use('/me', meRouter);

// Must stay last: JSON 404 for unknown routes, JSON errors for anything thrown.
app.use(notFound);
app.use(errorHandler);

export default app;
