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
const docsPath = '/api-docs';
const docsJsonPath = `${docsPath}.json`;
const swaggerUiOptions = { swaggerOptions: { url: docsJsonPath, validatorUrl: null } };
const docsRouter = new express.Router();

// The generated page uses relative assets; both URL forms must load them without a redirect.
const docsHtml = swaggerUi.generateHTML(null, swaggerUiOptions)
	.replace(/(href|src)="\.\//g, `$1="${docsPath}/`);
docsRouter.get('/', (_req, res) => res.send(docsHtml));
docsRouter.use((req, _res, next) => {
	// Only serve GET/HEAD for top-level assets, including the generated initializer.
	if ((req.method === 'GET' || req.method === 'HEAD') && /^\/[^/]+$/.test(req.path)) {
		return next();
	}
	return next('router');
}, swaggerUi.serveFiles(null, swaggerUiOptions));

app.use(docsJsonPath, (_req, res) => res.json(swaggerSpec));
app.use(docsPath, docsRouter);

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
