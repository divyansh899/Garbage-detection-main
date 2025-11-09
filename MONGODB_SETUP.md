# MongoDB Setup Guide

## Database Connection Error Fix

If you're seeing "Database connection error", follow these steps:

### Option 1: Repair the Database (Recommended)

If MongoDB fails to start due to corruption:

```bash
# Stop MongoDB if running
mongod --shutdown --dbpath ./data/db

# Repair the database
mongod --repair --dbpath ./data/db

# Start MongoDB
./start-mongodb.sh
```

### Option 2: Start Fresh (If repair doesn't work)

```bash
# Backup existing data (optional)
mv data/db data/db.backup

# Create new database directory
mkdir -p data/db

# Start MongoDB
./start-mongodb.sh
```

### Option 3: Use npm script

```bash
# Start MongoDB using npm
npm run mongodb:start

# Stop MongoDB
npm run mongodb:stop
```

### Manual Start

If the scripts don't work, start MongoDB manually:

```bash
# Start MongoDB in foreground (to see errors)
mongod --dbpath ./data/db

# Or start in background
mongod --dbpath ./data/db --fork --logpath ./data/db/mongod.log
```

### Verify MongoDB is Running

```bash
# Check if MongoDB is listening on port 27017
lsof -i :27017

# Or test the connection
mongosh mongodb://localhost:27017
```

### Common Issues

1. **Port 27017 already in use**: Another MongoDB instance might be running
   ```bash
   # Find and kill the process
   lsof -i :27017
   kill <PID>
   ```

2. **Permission denied**: Make sure you have write access to `data/db` directory
   ```bash
   chmod -R 755 data/db
   ```

3. **Lock file exists**: Remove the lock file
   ```bash
   rm -f data/db/mongod.lock
   ```

4. **Database corruption**: Use repair option (see Option 1 above)

### After Starting MongoDB

Once MongoDB is running, start your server:

```bash
npm start
```

The server will automatically connect to MongoDB and create the necessary collections.

