# student-learning-app

## Deploy to Vercel

1. Push this repository to GitHub.
2. Import the repository in Vercel.
3. Keep the project root at the repository root.
4. Deploy. Vercel uses `vercel.json` to build `frontend/` and serve the FastAPI app from `api/index.py`.

The frontend uses same-origin API URLs in production. Set `VITE_API_BASE_URL` only when the API is hosted on a separate domain.

For a custom frontend domain, optionally set `FRONTEND_ORIGIN` in Vercel's environment variables to the exact origin, such as `https://your-app.vercel.app`.

Authentication currently uses SQLite. Serverless deployments have ephemeral local storage, so configure `LEARNING_STUDIO_DB_PATH` to a persistent volume or replace SQLite with an external database for production authentication.