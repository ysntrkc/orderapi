const assert = require('node:assert/strict');
const { once } = require('node:events');
const { after, before, test } = require('node:test');

let server;
let baseUrl;

before(async () => {
	Object.assign(process.env, {
		NODE_ENV: 'test',
		PORT: '0',
		HOST: 'localhost',
		SESSION_SECRET: 'local-smoke-only',
		DB_DIALECT: 'postgres',
	});
	({ server } = require('../api'));
	if (!server.listening) {
		await once(server, 'listening');
	}
	baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
	if (server?.listening) {
		const closed = once(server, 'close');
		server.close();
		server.closeAllConnections();
		await closed;
	}
});

test('loads the API through Babel and serves health', async () => {
	const response = await fetch(`${baseUrl}/health`);
	assert.equal(response.status, 200);
	assert.deepEqual(await response.json(), { type: true, message: 'Server is up and running' });
});

test('serves the Swagger 2.0 contract at the existing JSON URL', async () => {
	const response = await fetch(`${baseUrl}/api-docs.json`);
	assert.equal(response.status, 200);
	const spec = await response.json();
	assert.equal(spec.swagger, '2.0');
	assert.equal(spec.host, 'localhost:0');
	assert.equal(spec.paths['/auth/login'].post.parameters[0].schema.$ref, '#/definitions/LoginUser');
	assert.equal(spec.securityDefinitions.JWT.name, 'access-token');
	assert.equal(spec.securityDefinitions.lang.name, 'lang');
});

[ '/api-docs', '/api-docs/' ].forEach(path => {
	test(`serves Swagger UI and loads local assets from ${path} without a redirect`, async () => {
		const pageUrl = `${baseUrl}${path}`;
		const response = await fetch(pageUrl, { redirect: 'manual' });
		assert.equal(response.status, 200);
		assert.match(response.headers.get('content-type'), /^text\/html/);
		const html = await response.text();

		for (const [ filename, contentType ] of [
			[ 'swagger-ui.css', /^text\/css/ ],
			[ 'swagger-ui-bundle.js', /javascript/ ],
			[ 'swagger-ui-standalone-preset.js', /javascript/ ],
			[ 'swagger-ui-init.js', /javascript/ ],
		]) {
			const assetPath = Array.from(html.matchAll(/(?:src|href)="([^"]+)"/g), match => match[1])
				.find(value => value.endsWith(`/${filename}`));
			assert.ok(assetPath, `${filename} is linked from ${path}`);
			const asset = await fetch(new URL(assetPath, pageUrl), { redirect: 'manual' });
			assert.equal(asset.status, 200, filename);
			assert.match(asset.headers.get('content-type'), contentType, filename);
			const body = await asset.text();
			if (filename === 'swagger-ui-init.js') {
				assert.match(body, /\/api-docs\.json/);
			}
		}
	});
});

[
	[ 'GET', '/api-docs/does-not-exist' ],
	[ 'GET', '/api-docs/does-not-exist/swagger-ui-init.js' ],
	[ 'POST', '/api-docs/' ],
	[ 'POST', '/api-docs/swagger-ui-init.js' ],
].forEach(([ method, path ]) => {
	test(`does not serve Swagger UI for ${method} ${path}`, async () => {
		const response = await fetch(`${baseUrl}${path}`, { method, redirect: 'manual' });
		assert.equal(response.status, 404);
		await response.text();
	});
});

test('bcrypt verifies existing $2a$ hashes and newly generated hashes', () => {
	const bcrypt = require('bcrypt');
	// This public fixture was generated independently with PostgreSQL pgcrypto.
	const password = 'compat-smoke-password';
	const legacyHash = '$2a$04$abcdefghijklmnopqrstuuprqL/SQTzWTz4fGVs8hAE8Qlol.XPdK';
	assert.equal(bcrypt.compareSync(password, legacyHash), true);
	assert.equal(bcrypt.compareSync('incorrect', legacyHash), false);
	assert.equal(bcrypt.compareSync(password, bcrypt.hashSync(password, 4)), true);
});
