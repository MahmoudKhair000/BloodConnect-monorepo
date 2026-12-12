import express, { type Express } from 'express';
import swaggerUi from 'swagger-ui-express';
import openApiDocument from './config/openapi.js';
//
import requestRouter from './routes/blood-request.routes.js';
import donorRouter from './routes/donor.routes.js';
import donationRouter from './routes/donation.routes.js';
import hospitalRouter from './routes/hospital.routes.js';
import staffRouter from './routes/staff.routes.js';
const app: Express = express();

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

export default app;
