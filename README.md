# OrderAPI

OrderAPI is an Express REST API for managing orders, backed by PostgreSQL.

## Local setup

Use Node.js 22 or 24 with npm, and a local PostgreSQL instance.

```sh
git clone https://github.com/ysntrkc/orderapi.git
cd orderapi
npm ci
cp .env.example .env
```

Before running the database commands, set `DB_PASS` and the other connection settings in `.env`. Generate separate `SESSION_SECRET` and `JWT_SECRET` values (for example, run `openssl rand -hex 32` once per secret). Keep `.env` out of Git.

```sh
npx sequelize-cli db:create
npx sequelize-cli db:migrate
npx sequelize-cli db:seed:all
npm start
```

## API docs and checks

Swagger UI is at `http://localhost:3000/api-docs/`, and the Swagger 2.0 document is at `http://localhost:3000/api-docs.json`. Update `api/src/config/swagger.json` when the API contract changes; it is no longer generated from controller comments at startup.

Run `npm run test:smoke` to check startup, `/health`, the docs, and bcrypt compatibility without a database. The legacy `npm test` script requires PostgreSQL and test files that are not checked into this repository.
