# Sneha Handlooms frontend

Run `npm.cmd ci` and `npm.cmd run dev` from this folder on Windows. Start the backend at `http://localhost:8080`, or change `BACKEND_PROXY_TARGET` in the shared `../env/.env.local` file. Vite loads local settings from the shared `env/` folder.

Set `VITE_GOOGLE_MAPS_API_KEY` in `../env/.env.local` for checkout address selection. This is a browser key and is included in the build. Restrict it to your frontend origins and the Maps JavaScript API. Keep private credentials out of any `VITE_` variable.

`npm.cmd test -- --run` runs the tests once. `npm.cmd run build` writes the production site to `dist`. Provide SPA fallback for frontend routes and route `/api`, `/uploads`, and `/ws` to the backend. Preserve the public host at the WebSocket proxy and support connection upgrades.

## Deploy on Render

Create a Docker web service from this repository in the same workspace and region as the Spring Boot private service. Build from `Dockerfile` and keep the default public port `10000`.

- Set `BACKEND_UPSTREAM` to the backend's internal `host:port`. Use the address from the backend's Connect menu, with no scheme or trailing slash.
- Set `VITE_GOOGLE_MAPS_API_KEY` for checkout address selection. Render passes it to the Docker build and the frontend bundle includes it. Use a browser key restricted to the deployed frontend origin.
- Set the backend's `app.allowed-origins` to the deployed frontend origin.

NGINX serves `dist`, including the Home carousel media, and forwards `/api`, `/uploads`, and `/ws` to Spring Boot. Verify that `/home` opens, `/api/theme` and `/ws/info` return JSON, and a product image remains available after a backend redeploy.

## Deploy the frontend on Vercel

Set the project root to this frontend folder. The `vercel.json` file builds the Vite site to `dist` and routes direct visits to pages such as `/home` through React Router.

In the Vercel project's environment variables, set `VITE_BACKEND_URL` to the backend's public HTTPS origin, for example `https://sneha-api.onrender.com`. Use the origin before the `/api` path. Set `VITE_GOOGLE_MAPS_API_KEY` if you use checkout map selection. Redeploy the frontend to apply build-time values.

Set `APP_ALLOWEDORIGINS` on the Render backend to the Vercel frontend origin and redeploy the backend. If you configure the backend through the `backend.properties` secret file, use `app.allowed-origins` there.

## Store administration

Administrators can open **Store appearance** and **Audit log** from the dashboard. Theme changes preview immediately in the appearance editor. Select **Default** for an individual setting or **Restore all defaults**, then **Save theme**. Use the audit log's search, filters, and pagination to inspect API activity.

Vendors crop each new product photo before upload. The editor exports a 1200 × 1500 portrait JPEG for a consistent catalog layout. Existing photos retain their original files. Customer registration creates customer accounts. Administrators and sales staff can invite vendor accounts, and the vendor must replace their temporary password on first sign-in.
