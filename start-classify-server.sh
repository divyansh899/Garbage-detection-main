#!/bin/bash

# Script to start the Python OpenCV classification server

echo "Starting Python OpenCV Classification Server..."
echo ""

# Check if Python is installed
if ! command -v python3 &> /dev/null && ! command -v python &> /dev/null; then
    echo "❌ Python is not installed!"
    echo "Please install Python 3.7 or higher"
    exit 1
fi

# Use python3 if available, otherwise python
PYTHON_CMD=$(command -v python3 || command -v python)

# Check if required packages are installed
echo "Checking Python dependencies..."
if ! $PYTHON_CMD -c "import flask" 2>/dev/null; then
    echo "⚠️  Flask not found. Installing dependencies..."
    echo "   Attempting to install with --user flag..."
    $PYTHON_CMD -m pip install --user -r requirements.txt || {
        echo "   Installation failed. Trying without --user flag..."
        $PYTHON_CMD -m pip install -r requirements.txt || {
            echo "❌ Failed to install dependencies!"
            echo "   Please install manually: pip install -r requirements.txt"
            echo "   Or use a virtual environment:"
            echo "   python3 -m venv venv"
            echo "   source venv/bin/activate"
            echo "   pip install -r requirements.txt"
            exit 1
        }
    }
fi

if ! $PYTHON_CMD -c "import cv2" 2>/dev/null; then
    echo "⚠️  OpenCV not found. Installing dependencies..."
    $PYTHON_CMD -m pip install --user -r requirements.txt || $PYTHON_CMD -m pip install -r requirements.txt
fi

# Start the server
echo ""
echo "Starting classification server on port 5000..."
echo "Press Ctrl+C to stop"
echo ""

$PYTHON_CMD classify_server.py

