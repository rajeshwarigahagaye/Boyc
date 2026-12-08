# BOYC Data Storage Location

## MongoDB Storage

BOYC stores user accounts and drama reviews in MongoDB through the backend. The database is selected by the `MONGODB_URI` in `server/.env`; it may be a local MongoDB instance or a hosted MongoDB Atlas cluster. Do not share the URI because it can contain database credentials.

For local development, create `server/.env` from `server/.env.example`. MongoDB's physical data directory depends on the local MongoDB installation and service configuration; it is not fixed by the app. In production, use a hosted MongoDB service for access across devices.

## 📂 Database Structure

The database name is `boyc-movie-diary` when using the local URI in `server/.env`. The actual database and storage location depend on the configured MongoDB URI and server.

## 🗄️ Your Database

**Database Name:** `boyc-movie-diary`

**Collections (Tables):**
1. `users` - User accounts
   - `_id` (MongoDB ObjectId)
   - username
   - email
   - password (bcrypt hash)
   - profileImage (optional)
   - primaryColor
   - secondaryColor
   - createdAt / updatedAt

2. `reviews` - Drama reviews
   - `_id` (review ID)
   - userId (MongoDB ObjectId reference to owner)
   - name (drama name)
   - imageUrl (URL poster or persistent Cloudinary URL)
   - genre
   - dramaOrigin
   - numberOfEP
   - watchedEpisodes
   - watchStatus
   - rating
   - description
   - yourPOV
   - timestamp
   - createdAt / updatedAt

Uploaded posters are stored in Cloudinary, not in MongoDB or browser storage; MongoDB stores their permanent URLs. URL-based posters remain externally hosted.

## 🔍 How to View Your Data

### Method 1: MongoDB Compass (GUI - Recommended)

1. **Download MongoDB Compass:**
   - Visit: https://www.mongodb.com/try/download/compass
   - Install the application

2. **Connect:**
   - Open MongoDB Compass
   - Use the MongoDB connection URI configured for the backend (for local default: `mongodb://127.0.0.1:27017`)
   - Click "Connect"

3. **Browse Your Data:**
   - Click on database: `boyc-movie-diary`
   - Click on collection: `reviews` or `users`
   - View all your drama reviews!

### Method 2: MongoDB Shell (CLI)

```bash
# Open MongoDB Shell
mongosh

# Switch to your database
use boyc-movie-diary

# View all drama reviews
db.reviews.find().pretty()

# View all users
db.users.find().pretty()

# Count reviews
db.reviews.countDocuments()

# Find specific drama
db.reviews.find({ name: "Drama Name" })

# Exit
exit
```

### Local MongoDB Files

MongoDB's data directory varies by version and service configuration. Find the configured `dbPath` in the MongoDB service configuration; `.wt` files are binary and should be inspected with Compass or `mongosh`.

## 💾 Data Persistence

When using local MongoDB with the WiredTiger storage engine, its data files:

✅ **Permanent storage** - Data written to disk, not RAM  
✅ **Survives restarts** - Computer, MongoDB, or browser restarts  
✅ **ACID compliant** - Atomic, Consistent, Isolated, Durable  
✅ **Crash recovery** - Journal logs protect against data loss  
✅ **Compression** - Efficient disk space usage  

## 🔒 Data Security

- Passwords are hashed with bcryptjs (not stored in plain text)
- Each user can only access their own reviews
- JWT tokens expire after 7 days
- Reviews are scoped to the authenticated user on the backend
- Uploaded image and email provider credentials stay on the backend

## 📊 Check Database Size

```bash
# In MongoDB Shell
use boyc-movie-diary
db.stats()
```

This will show:
- Database size
- Number of collections
- Number of documents
- Storage size
- Index size

## 🗑️ Data Deletion

Your data is ONLY deleted when:
1. You click "Delete Review" button in the app
2. You manually delete from MongoDB
3. You drop the database: `db.dropDatabase()`
4. You uninstall MongoDB and delete data folder

## 🔄 Backup Your Data

To backup your drama reviews:

```bash
# Export to JSON
mongodump --db boyc-movie-diary --out C:\backup\

# Restore from backup
mongorestore --db boyc-movie-diary C:\backup\boyc-movie-diary\
```

## 📈 Monitor Your Data

Check if MongoDB is running:
```bash
mongosh --eval "db.adminCommand('ping')"
```

Check your reviews count:
```bash
mongosh --eval "use boyc-movie-diary; db.reviews.countDocuments()"
```

---

Back up the configured MongoDB database regularly. For access across devices, the backend must use a reachable hosted MongoDB database; a local-only MongoDB instance is available only to devices that can reach that server.
