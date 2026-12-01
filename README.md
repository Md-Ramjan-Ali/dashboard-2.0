# Admin Panel

An initial admin panel setup built with Next.js App Router, React, TypeScript, Tailwind CSS, and Redux Toolkit. The current setup provides the shared dashboard layout, responsive sidebar and navbar, and a placeholder dashboard page.

## Current setup status

- The dashboard layout is available at `/dashboard`.
- Sidebar links are configured in `src/components/layout/sidebar-items.ts`. The initial setup currently includes the Dashboard link.
- Authentication and role based sidebar filtering are temporarily bypassed for local dashboard setup. The Next.js proxy currently allows page navigation without a login token.
- API requests can still require a configured backend and valid credentials. Configure `NEXT_PUBLIC_API_URL` before using backend connected features.
- The dashboard page is currently a placeholder. Add dashboard widgets and routes as the panel is developed.

Restore authentication before deploying this panel or exposing it to users.

## Requirements

- Node.js 20.9 or newer
- npm

## Getting started

1. Install dependencies:

   ```bash
   npm install
   ```

2. (Optional) Configure the backend API URL in a root `.env.local` file:

   ```env
   NEXT_PUBLIC_API_URL=http://localhost:5000/api
   ```

   Replace the example URL with the API server's base URL. If you are only working on the static dashboard layout, this value can be omitted.

3. Start the development server:

   ```bash
   npm run dev
   ```

4. Open [http://localhost:3000](http://localhost:3000). The root page redirects to `/dashboard`.

## Available commands

| Command | Description |
| --- | --- |
| `npm run dev` | Run the development server (includes the repository security check). |
| `npm run build` | Check repository files and build the production bundle. |
| `npm run start` | Check repository files and serve the production build. |
| `npm run lint` | Run ESLint. |

## Project structure

```text
src/
  app/
    (dashboard)/       Dashboard route group and shared layout
    (auth)/            Login page
  components/
    layout/            Sidebar, navbar, and sidebar item configuration
    shared/            Reusable application components
    ui/                UI primitives
  providers/           Redux and theme providers
  redux/               Redux store, slices, and API services
```

## Adding sidebar routes

Add a `NavItem` to `SIDEBAR_ITEMS` in `src/components/layout/sidebar-items.ts`. Create the matching page under `src/app/(dashboard)/` so Next.js can resolve the configured link.

## License

This project is proprietary and confidential. All rights reserved by Shukran Company.
