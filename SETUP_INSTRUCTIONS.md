# Setup Instructions - Classification System

## Quick Fix for "Failed to Classify Image" Error

### The Problem
The error "Failed to classify image" usually means:
1. **Python server is not running** (most common)
2. **Python dependencies are not installed**
3. **Connection issue between Express and Python server**

### Solution

#### Step 1: Install Python Dependencies

```bash
# Try installing with --user flag (for externally managed environments)
python3 -m pip install --user -r requirements.txt

# Or if that fails, use a virtual environment:
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
```

#### Step 2: Start Python Classification Server

**Terminal 1:**
```bash
python3 classify_server.py
```

You should see:
```
==================================================
Garbage Classification Server
Using OpenCV and TensorFlow
==================================================
Starting server on port 5000...
Health check: http://localhost:5000/health
Classification: http://localhost:5000/classify
```

#### Step 3: Start Express Server

**Terminal 2:**
```bash
npm start
# Or
node server.js
```

You should see:
```
Server running on port 3000
```

#### Step 4: Test the Setup

Run the test script:
```bash
./test-classification.sh
```

Or test manually:
```bash
# Test Python server
curl http://localhost:5000/health

# Test Express server
curl http://localhost:3000/api/classify-health
```

### Verification

1. **Check Python server is running:**
   ```bash
   curl http://localhost:5000/health
   ```
   Should return: `{"status":"ok",...}`

2. **Check Express server can reach Python:**
   ```bash
   curl http://localhost:3000/api/classify-health
   ```
   Should return: `{"status":"healthy",...}`

3. **Test classification:**
   - Open: `http://localhost:3000/ai`
   - Upload or capture an image
   - Click "Classify Garbage"
   - Should see classification result

### Troubleshooting

#### Error: "Classification service not available"
- **Cause**: Python server is not running
- **Fix**: Start Python server with `python3 classify_server.py`

#### Error: "Module not found" or "Flask not found"
- **Cause**: Python dependencies not installed
- **Fix**: Install dependencies with `pip install -r requirements.txt`

#### Error: "Request timeout"
- **Cause**: Python server is slow or unresponsive
- **Fix**: Restart Python server

#### Error: "Image preprocessing failed"
- **Cause**: Invalid image format
- **Fix**: Try a different image (JPG, PNG format)

### Debugging

Check the console logs:

1. **Express Server Console** - Look for:
   - `=== CLASSIFICATION REQUEST START ===`
   - `[STEP 1]` through `[STEP 6]`
   - `[ERROR]` markers

2. **Python Server Console** - Look for:
   - `=== PYTHON SERVER: CLASSIFICATION REQUEST START ===`
   - `[PYTHON]` markers
   - `[PYTHON ERROR]` markers

3. **Browser Console** - Check for:
   - Network errors
   - JavaScript errors
   - Error messages

### Quick Start (All in One)

```bash
# Install dependencies
python3 -m pip install --user -r requirements.txt

# Start Python server (Terminal 1)
python3 classify_server.py

# Start Express server (Terminal 2)
npm start

# Test
./test-classification.sh
```

### Using Virtual Environment (Recommended)

```bash
# Create virtual environment
python3 -m venv venv

# Activate it
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Start Python server
python3 classify_server.py

# In another terminal, start Express server
npm start
```

## Summary

The classification system requires:
1. ✅ Python 3.7+ installed
2. ✅ Python dependencies installed (Flask, OpenCV, NumPy, etc.)
3. ✅ Python server running on port 5000
4. ✅ Express server running on port 3000

Once all these are in place, classification should work!

