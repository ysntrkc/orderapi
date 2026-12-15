import express from 'express';
import bodyParser from 'body-parser';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import http from 'http';
import session from 'express-session';
import swaggerUi from 'swagger-ui-express';

import routes from './routes';
import swaggerDocument from './src/config/swagger.json';
const PORT = process.env.PORT || 3000;

const app = express();
const server = http.createServer(app);

const swaggerSpec = { ...swaggerDocument, host: `${process.env.HOST}:${process.env.PORT}` };
app.use('/api-docs.json', (_req, res) => res.json(swaggerSpec));
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(null, {
	swaggerOptions: { url: '/api-docs.json', validatorUrl: null },
}));

app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(cors());

app.use(session({
	secret: process.env.SESSION_SECRET,
	saveUninitialized: true,
	cookie: {
		maxAge: 1000 * 60 * 60 * 24,	// 1 day
	},
	resave: false,
}));

app.use((req, _res, next) => {
	req.headers.lang = req.headers.lang || 'tr';
	next();
});

app.use('/', routes);

app.get('/health', (_req, res) => {
	return res.json({
		type: true,
		message: 'Server is up and running',
	});
});

server.listen(PORT, () => {
	console.log(`Server is running on port ${PORT}`);
});

export { server };
export default app;
