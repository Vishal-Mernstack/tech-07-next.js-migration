# TECH 07 Next.js Migration

Analyze the existing TECH 07 GitHub repository and migrate the complete application to Next.js App Router with TypeScript.

Preserve the existing branding, page designs, animations, responsive layouts, product catalogue, admin panel and database records.

Requirements:

Use Next.js App Router with React Server Components where appropriate.

Convert existing public routes into Next.js pages.

Implement secure admin routes using server-side authorization.

Integrate Supabase PostgreSQL, Supabase Auth and Supabase Storage.

Use Tailwind CSS and preserve the existing design system.

Implement server actions or route handlers for backend operations.

Ensure public and private database access is correctly separated through RLS.

Use Next.js image optimization and SEO metadata.

Preserve all 20 catalogue records and existing database migrations.

Ensure serverless compatibility with Vercel.

Remove obsolete framework configuration and unused dependencies after migration.

Do not introduce Docker or a separate Express server.

Add automated tests for authentication, authorization, product CRUD and repair booking.

Run npm run lint, type checking, tests and npm run build.

Fix all errors before completion.

Update README.md and .env.example with deployment instructions.

Work in the feature/nextjs-production branch.

Do not unnecessarily redesign the application or remove existing functionality. Implement the migration autonomously and prepare a production-ready pull request.

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/20543df0-6852-47d3-898c-a88d013ebfc4).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
