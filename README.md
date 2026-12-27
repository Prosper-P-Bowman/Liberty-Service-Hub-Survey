# Liberty Service Hub Survey

Next.js survey platform for creating surveys, sharing public response links/QR codes, collecting responses, and viewing analytics.

Public GitHub repository:

https://github.com/Prosper-P-Bowman/Liberty-Service-Hub-Survey

## Features

- Creator and respondent accounts
- Survey creation and editing
- Public and login-required survey responses
- Dashboard analytics
- Response export
- Password reset and contact flows
- English, Spanish, and French interface support

## Local development

Requirements:

- Node.js 20 or newer
- PostgreSQL
- SMTP configuration for password reset and email features

Install dependencies:

```bash
npm install
```

Copy `.env.example` to `.env` and configure local values. Never commit `.env` or real secrets.

```bash
npx prisma generate
npx prisma db push
npm run dev
```

Open `http://localhost:3000`.

## Validation

```bash
npm test
npm run build
npm audit
```

## Production

Production deployment requires HTTPS, a hosted PostgreSQL database, secure NextAuth configuration, SMTP, proxy trust configuration, and environment-specific secrets.
