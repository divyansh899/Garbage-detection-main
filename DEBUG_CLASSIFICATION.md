# Debugging Classification Errors

## How to Trace "Failed to Classify Image" Errors

I've added comprehensive logging throughout the classification flow. Here's how to use it:

## Step-by-Step Debugging

### 1. Check Server Logs

When you try to classify an image, check the console logs:

#### Express Server (Node.js) Logs
Look for these markers:
- `=== CLASSIFICATION REQUEST START ===` - Request received
- `[STEP 1]` - Forwarding to Python server
- `[STEP 2]` - Attempting connection
- `[STEP 3]` - Response received
- `[STEP 4]` - Parsing JSON
- `[STEP 5]` - Result received
- `[STEP 6]` - Final result
- `[ERROR]` - Any errors

#### Python Server Logs
Look for these markers:
- `=== PYTHON SERVER: CLASSIFICATION REQUEST START ===` - Request received
- `[PYTHON]` - Processing steps
- `[PYTHON ERROR]` - Errors
- `=== PYTHON SERVER: CLASSIFICATION REQUEST END ===` - Request completed

### 2. Common Error Scenarios

#### Error: "Classification service not available"
**Location**: Express server logs show `[ERROR] Connection error`
**Cause**: Python server is not running
**Solution**: 
```bash
python classify_server.py
# Or
npm run classify:server
```

#### Error: "Request timeout"
**Location**: Express server logs show `[ERROR] Request timeout`
**Cause**: Python server is slow or unresponsive
**Solution**: Restart Python server or check if it's processing

#### Error: "Image preprocessing failed"
**Location**: Python server logs show `[PYTHON ERROR] Image preprocessing failed`
**Cause**: Invalid image format or corrupted image
**Solution**: Try a different image

#### Error: "Classification failed"
**Location**: Python server logs show `[PYTHON ERROR]` or `WARNING: Both model and OpenCV classification failed`
**Cause**: Image processing or classification error
**Solution**: Check Python server logs for specific error

### 3. Tracing the Error Flow

1. **Frontend** → Sends request to `/api/classify-garbage`
   - Check browser console for errors

2. **Express Server** → Forwards to Python server
   - Check Express server console for `[STEP 1]` through `[STEP 6]`
   - Look for `[ERROR]` markers

3. **Python Server** → Processes image
   - Check Python server console for `[PYTHON]` markers
   - Look for `[PYTHON ERROR]` markers

### 4. Quick Diagnostic Commands

```bash
# Check if Python server is running
curl http://localhost:5000/health

# Check if Express server is running
curl http://localhost:3000/api/classify-health

# Check running processes
ps aux | grep -E "(python|classify_server|node|server.js)" | grep -v grep
```

### 5. What to Look For

When you see "Failed to classify image", check:

1. **Express Server Console**:
   - What step did it reach? (STEP 1-6)
   - Any `[ERROR]` messages?
   - Connection error or timeout?

2. **Python Server Console**:
   - Did it receive the request? (Look for `=== PYTHON SERVER: CLASSIFICATION REQUEST START ===`)
   - Any `[PYTHON ERROR]` messages?
   - What was the final result?

3. **Browser Console**:
   - What error message is shown?
   - Check the network tab for the request/response

### 6. Most Common Issue

**Python server is not running**

Check:
```bash
curl http://localhost:5000/health
```

If it fails, start the Python server:
```bash
python classify_server.py
```

You should see:
```
Garbage Classification Server
Using OpenCV and TensorFlow
==================================================
Starting server on port 5000...
```

## Next Steps

1. Try classifying an image
2. Check the Express server console logs
3. Check the Python server console logs (if running)
4. Look for the `[ERROR]` or `[PYTHON ERROR]` markers
5. Share the specific error message you see

The detailed logging will show exactly where the error is occurring!

