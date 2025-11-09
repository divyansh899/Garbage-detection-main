# Quick Start Guide - OpenCV Classification

## Setup in 3 Steps

### Step 1: Install Python Dependencies

```bash
npm run classify:install
```

Or manually:
```bash
pip install -r requirements.txt
```

### Step 2: Start Python Classification Server

In one terminal:
```bash
npm run classify:server
```

Or:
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

### Step 3: Start Node.js Server

In another terminal:
```bash
npm start
```

### Step 4: Test It!

1. Open: `http://localhost:3000/ai`
2. Upload or capture an image
3. Click "Classify Garbage"
4. See the classification result!

## What You Get

✅ **No API keys needed** - Everything runs locally
✅ **Works offline** - No internet required
✅ **Privacy** - Images never leave your computer
✅ **Fast** - Local processing is quick
✅ **Free** - No API costs

## With or Without Trained Model

- **With Model**: If you have `models/custom_garbage.h5`, it uses TensorFlow CNN
- **Without Model**: Uses OpenCV color analysis as fallback

## Troubleshooting

**"Classification service not available"**
→ Make sure Python server is running: `npm run classify:server`

**"Module not found"**
→ Install dependencies: `npm run classify:install`

**Port 5000 already in use**
→ Change port: `PORT=5001 python classify_server.py`

