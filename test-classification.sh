#!/bin/bash

# Test script to verify classification setup

echo "=========================================="
echo "Testing Classification Setup"
echo "=========================================="
echo ""

# Check Python
echo "1. Checking Python..."
if command -v python3 &> /dev/null; then
    PYTHON_CMD=python3
    echo "   ✓ Python3 found: $(python3 --version)"
elif command -v python &> /dev/null; then
    PYTHON_CMD=python
    echo "   ✓ Python found: $(python --version)"
else
    echo "   ✗ Python not found!"
    exit 1
fi

# Check Python dependencies
echo ""
echo "2. Checking Python dependencies..."
if $PYTHON_CMD -c "import flask" 2>/dev/null; then
    echo "   ✓ Flask installed"
else
    echo "   ✗ Flask not installed"
    echo "   Run: pip install -r requirements.txt"
fi

if $PYTHON_CMD -c "import cv2" 2>/dev/null; then
    echo "   ✓ OpenCV installed"
else
    echo "   ✗ OpenCV not installed"
    echo "   Run: pip install -r requirements.txt"
fi

if $PYTHON_CMD -c "import numpy" 2>/dev/null; then
    echo "   ✓ NumPy installed"
else
    echo "   ✗ NumPy not installed"
    echo "   Run: pip install -r requirements.txt"
fi

# Check Node.js
echo ""
echo "3. Checking Node.js..."
if command -v node &> /dev/null; then
    echo "   ✓ Node.js found: $(node --version)"
else
    echo "   ✗ Node.js not found!"
    exit 1
fi

# Check if Python server is running
echo ""
echo "4. Checking Python server..."
if curl -s http://localhost:5000/health > /dev/null 2>&1; then
    echo "   ✓ Python server is running on port 5000"
    curl -s http://localhost:5000/health | python3 -m json.tool 2>/dev/null || echo "   Response: $(curl -s http://localhost:5000/health)"
else
    echo "   ✗ Python server is NOT running on port 5000"
    echo "   Start it with: python classify_server.py"
fi

# Check if Express server is running
echo ""
echo "5. Checking Express server..."
if curl -s http://localhost:3000/api/classify-health > /dev/null 2>&1; then
    echo "   ✓ Express server is running on port 3000"
    curl -s http://localhost:3000/api/classify-health | python3 -m json.tool 2>/dev/null || echo "   Response: $(curl -s http://localhost:3000/api/classify-health)"
else
    echo "   ✗ Express server is NOT running on port 3000"
    echo "   Start it with: npm start or node server.js"
fi

# Check file syntax
echo ""
echo "6. Checking file syntax..."
if $PYTHON_CMD -m py_compile classify_server.py 2>/dev/null; then
    echo "   ✓ classify_server.py syntax is correct"
else
    echo "   ✗ classify_server.py has syntax errors"
fi

echo ""
echo "=========================================="
echo "Test Complete"
echo "=========================================="
echo ""
echo "To start the servers:"
echo "  1. Python server: python classify_server.py"
echo "  2. Express server: npm start"
echo ""
echo "Or use: ./start-all.sh"

