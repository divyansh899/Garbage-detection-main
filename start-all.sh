#!/bin/bash

# Script to start both the Python classification server and Node.js server

echo "=========================================="
echo "Starting Garbage Classification System"
echo "=========================================="
echo ""

# Check if Python is installed
if ! command -v python3 &> /dev/null && ! command -v python &> /dev/null; then
    echo "❌ Python is not installed!"
    echo "Please install Python 3.7 or higher"
    exit 1
fi

# Use python3 if available, otherwise python
PYTHON_CMD=$(command -v python3 || command -v python)

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "❌ Node.js is not installed!"
    echo "Please install Node.js"
    exit 1
fi

# Check if required Python packages are installed
echo "Checking Python dependencies..."
if ! $PYTHON_CMD -c "import flask" 2>/dev/null; then
    echo "⚠️  Flask not found. Installing dependencies..."
    $PYTHON_CMD -m pip install -r requirements.txt
fi

if ! $PYTHON_CMD -c "import cv2" 2>/dev/null; then
    echo "⚠️  OpenCV not found. Installing dependencies..."
    $PYTHON_CMD -m pip install -r requirements.txt
fi

# Check if Node.js dependencies are installed
if [ ! -d "node_modules" ]; then
    echo "⚠️  Node.js dependencies not found. Installing..."
    npm install
fi

echo ""
echo "Starting Python classification server on port 5000..."
echo "Starting Node.js server on port 3000..."
echo ""
echo "Press Ctrl+C to stop both servers"
echo ""

# Start Python server in background
$PYTHON_CMD classify_server.py &
PYTHON_PID=$!

# Wait a moment for Python server to start
sleep 2

# Start Node.js server
node server.js &
NODE_PID=$!

# Function to cleanup on exit
cleanup() {
    echo ""
    echo "Stopping servers..."
    kill $PYTHON_PID 2>/dev/null
    kill $NODE_PID 2>/dev/null
    exit
}

# Trap Ctrl+C
trap cleanup INT TERM

# Wait for both processes
wait

