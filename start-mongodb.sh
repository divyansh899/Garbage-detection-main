#!/bin/bash

# Script to start MongoDB for the Garbage Detection project

DB_PATH="./data/db"
LOG_PATH="./data/db/mongod.log"

# Check if MongoDB is already running
if lsof -i :27017 | grep -q LISTEN; then
    echo "✓ MongoDB is already running on port 27017"
    exit 0
fi

# Create data directory if it doesn't exist
mkdir -p "$DB_PATH"

# Remove lock file if it exists (in case of improper shutdown)
if [ -f "$DB_PATH/mongod.lock" ]; then
    echo "Removing stale lock file..."
    rm -f "$DB_PATH/mongod.lock"
fi

# Try to repair database if it exists and has issues
if [ -d "$DB_PATH" ] && [ "$(ls -A $DB_PATH 2>/dev/null)" ]; then
    echo "Checking database integrity..."
    # If repair is needed, user should run: mongod --repair --dbpath ./data/db
fi

# Start MongoDB
echo "Starting MongoDB..."
if mongod --dbpath "$DB_PATH" --logpath "$LOG_PATH" --fork 2>&1; then
    # Wait a moment for MongoDB to start
    sleep 3
    
    # Check if MongoDB started successfully
    if lsof -i :27017 | grep -q LISTEN; then
        echo "✓ MongoDB started successfully on port 27017"
        echo "Log file: $LOG_PATH"
        exit 0
    else
        echo "✗ MongoDB process started but not listening on port 27017"
        echo "Check the log file: $LOG_PATH"
        echo ""
        echo "If you see database corruption errors, try:"
        echo "  mongod --repair --dbpath ./data/db"
        exit 1
    fi
else
    echo "✗ Failed to start MongoDB"
    echo "Check the log file: $LOG_PATH"
    echo ""
    echo "Common solutions:"
    echo "1. Repair database: mongod --repair --dbpath ./data/db"
    echo "2. Start fresh: rm -rf ./data/db && mkdir -p ./data/db"
    echo "3. Check if port 27017 is in use: lsof -i :27017"
    exit 1
fi

