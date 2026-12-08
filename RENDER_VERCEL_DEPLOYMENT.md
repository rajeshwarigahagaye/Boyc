# Deploy BOYC with Render and Vercel

The repository includes a Render Blueprint in `render.yaml` and Vercel configuration in `vercel.json`. Deployments are created from the GitHub repository; do not commit local `.env` files or production credentials.

## 1. Deploy the frontend to Vercel

1. Push the repository to GitHub.
2. In Vercel, choose **Add New → Project** and import `rajeshwarigahagaye/Boyc`.
3. Keep the project root at the repository root. Use the Vite defaults (`npm run build`, output directory `dist`).
4. Deploy once to obtain the production URL, such as `https://boyc.vercel.app`.

The app's route base defaults to `/` for Vercel. The existing GitHub Pages workflow sets `/Boyc/` separately.

## 2. Deploy the backend to Render

1. Create a MongoDB Atlas database and copy its connection URI.
2. In Render, choose **New → Blueprint**, connect the same GitHub repository, and apply the root `render.yaml`.
3. Set `MONGODB_URI` to the Atlas URI when prompted. Render generates `JWT_SECRET`.
4. Wait for the service to deploy, then check `https://<render-service>.onrender.com/api/health`.
5. In the Render service's environment settings, set `FRONTEND_URL` to the Vercel production URL, including `https://` (a trailing slash is fine), then redeploy if needed.

## 3. Connect the frontend to the backend

In the Vercel project's **Settings → Environment Variables**, set `VITE_API_URL` for Production to:

```text
https://<render-service>.onrender.com/api
```

Redeploy the Vercel project so the build includes the API URL.

## Optional integrations

- Poster uploads in production require `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET` in Render.
- Password-reset emails require `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, and `MAIL_FROM` in Render.

Keep all backend secrets in Render's environment settings. `VITE_API_URL` is a public frontend setting and belongs in Vercel, not in a committed `.env` file.
