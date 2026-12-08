# BOYC Backend Server

## Setup Instructions

Use Node.js 20.19 or newer (the frontend uses Vite 7; the password-reset mailer also requires Node.js 20+).

### 1. Install Dependencies
```bash
cd server
npm install
```

### 2. Setup MongoDB
Make sure MongoDB is installed and running on your system.

**Install MongoDB:**
- Windows: Download from https://www.mongodb.com/try/download/community
- Mac: `brew install mongodb-community`
- Linux: Follow official MongoDB installation guide

**Start MongoDB:**
```bash
# Windows (run as service or)
mongod

# Mac/Linux
brew services start mongodb-community
# or
sudo systemctl start mongod
```

### 3. Configure Environment Variables
```bash
cp .env.example .env
```

Edit `.env` and set MongoDB/JWT settings. To enable poster uploads and password reset, also configure:
```
CLOUDINARY_CLOUD_NAME=...
CLOUDINARY_API_KEY=...
CLOUDINARY_API_SECRET=...
SMTP_HOST=...
SMTP_PORT=587
SMTP_USER=...
SMTP_PASSWORD=...
MAIL_FROM=BOYC <no-reply@example.com>
FRONTEND_URL=http://localhost:5173/Boyc/
```

When `NODE_ENV=development` (or unset) and Cloudinary is not configured, uploaded posters are written to `server/uploads/posters` and served by the backend. This is for local development only and the directory is git-ignored. Configure Cloudinary for persistent production uploads; the Cloudinary secret and SMTP credentials are only used by the backend. Create a restricted Cloudinary account/API key and use an SMTP provider's application credentials. Do not put these values in the frontend `.env` or commit `server/.env`.

### 4. Start the Server
```bash
# Development mode (with auto-reload)
npm run dev

# Production mode
npm start
```

Server will run on `http://localhost:5000`

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
- `POST /api/auth/forgot-password` - Request an email reset link (rate limited)
- `GET /api/auth/reset-password/:token` - Validate an unexpired reset link
- `POST /api/auth/reset-password` - Set a new password with a valid token

### Reviews
- `GET /api/reviews` - Get all reviews (requires auth)
- `POST /api/reviews` - Create review (requires auth)
- `PUT /api/reviews/:id` - Update review (requires auth)
- `DELETE /api/reviews/:id` - Delete review (requires auth)
- `GET /api/reviews/search?q=query` - Search reviews (requires auth)
- `POST /api/uploads/poster` - Upload a JPG, PNG, or WEBP poster up to 5 MB (requires auth)

### Users
- `GET /api/users/profile` - Get user profile (requires auth)
- `PUT /api/users/theme` - Update theme preferences (requires auth)

## Testing the API

Use tools like Postman or curl:

```bash
# Health check
curl http://localhost:5000/api/health

# Register
curl -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"username":"testuser","email":"test@example.com","password":"StrongPass1","confirmPassword":"StrongPass1"}'

# Login
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"identifier":"testuser","password":"StrongPass1"}'
```


## Deployment to Production

### Deploy to Render.com (Free - Recommended)

1. **Prepare for deployment:**
   - Ensure `render.yaml` exists in this directory
   - Push code to GitHub

2. **Create MongoDB Atlas database:**
   - Go to [MongoDB Atlas](https://www.mongodb.com/cloud/atlas)
   - Create free M0 cluster
   - Get connection string

3. **Deploy on Render:**
   - Go to [Render.com](https://render.com)
   - Sign up with GitHub
   - New → Web Service
   - Connect your repository
   - Root Directory: `server`
   - Build Command: `npm install`
   - Start Command: `npm start`

4. **Set environment variables on Render:**
   - `MONGODB_URI`: Your MongoDB Atlas connection string
   - `JWT_SECRET`: Random secure string
   - `NODE_ENV`: `production`

5. **Update CORS in `server.js`:**
   ```javascript
   app.use(cors({
     origin: [
       'http://localhost:5173',
       'https://yourusername.github.io'
     ],
     credentials: true
   }));
   ```

6. **Deploy and get your backend URL**
   - Example: `https://boyc-backend.onrender.com`

**📖 See `../BACKEND_DEPLOYMENT.md` for detailed deployment guide**

### After Deployment

Update your frontend `.env`:
```env
VITE_API_URL=https://your-backend-url.onrender.com/api
```

Then rebuild and redeploy your frontend to GitHub Pages.

## Troubleshooting

### "Cannot connect to MongoDB"
- Check if MongoDB is running locally
- For production, verify MongoDB Atlas connection string
- Whitelist IP addresses in MongoDB Atlas (use 0.0.0.0/0 for all)

### "JWT must be provided"
- Ensure `JWT_SECRET` is set in environment variables
- Check if token is being sent in Authorization header

### CORS Errors
- Add your frontend URL to CORS origins in `server.js`
- Restart server after changes

### Port Already in Use
```bash
# Windows
netstat -ano | findstr :5000
taskkill /PID <PID> /F

# Mac/Linux
lsof -ti:5000 | xargs kill -9
```

## Project Structure

```
server/
├── middleware/
│   └── auth.js          # JWT authentication middleware
├── models/
│   ├── User.js          # User schema
│   └── Review.js        # Review schema
├── routes/
│   ├── auth.js          # Authentication routes
│   ├── reviews.js       # Review CRUD routes
│   └── users.js         # User profile routes
├── .env.example         # Environment variables template
├── render.yaml          # Render deployment config
├── server.js            # Main server file
└── package.json         # Dependencies
```

## Environment Variables Reference

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `PORT` | No | 5000 | Server port |
| `MONGODB_URI` | Yes | - | MongoDB connection string |
| `JWT_SECRET` | Yes | - | Secret for JWT tokens |
| `NODE_ENV` | No | development | Environment mode |
| `FRONTEND_URL` | No | local BOYC URL | Frontend URL including `/Boyc/` path, used in email reset links |
| `CLOUDINARY_CLOUD_NAME` | Required for production uploads | - | Cloudinary cloud name |
| `CLOUDINARY_API_KEY` | Required for production uploads | - | Cloudinary API key |
| `CLOUDINARY_API_SECRET` | Required for production uploads | - | Cloudinary API secret; backend only |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `MAIL_FROM` | Required for password reset email | - | SMTP email delivery settings |

## Security Notes

- Passwords are hashed with bcrypt (10 rounds)
- JWT tokens expire after 7 days
- CORS is configured for specific origins only
- All review routes require authentication
- Input validation on all endpoints
