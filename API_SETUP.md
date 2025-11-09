# API Setup Guide for Garbage Classification

## Overview

The garbage classification feature uses the Lovable AI Gateway to classify images. You need to set up an API key to use this feature.

## Setup Instructions

### 1. Get Your API Key

You need a `LOVABLE_API_KEY` to use the AI classification service. This key is used to access the AI gateway.

### 2. Set the Environment Variable

Before starting your server, set the `LOVABLE_API_KEY` environment variable:

**On macOS/Linux:**
```bash
export LOVABLE_API_KEY="your-api-key-here"
npm start
```

**Or create a `.env` file in the project root:**
```
LOVABLE_API_KEY=your-api-key-here
```

**On Windows (Command Prompt):**
```cmd
set LOVABLE_API_KEY=your-api-key-here
npm start
```

**On Windows (PowerShell):**
```powershell
$env:LOVABLE_API_KEY="your-api-key-here"
npm start
```

### 3. Verify It's Working

1. Start your server: `npm start`
2. Navigate to: `http://localhost:3000/ai`
3. Upload or capture an image
4. Click "Classify Garbage"
5. You should see the classification result

### 4. Troubleshooting

**Error: "API key not configured"**
- Make sure you've set the `LOVABLE_API_KEY` environment variable
- Restart your server after setting the variable
- Check that the variable name is exactly `LOVABLE_API_KEY`

**Error: "AI gateway error"**
- Check your internet connection
- Verify your API key is valid
- Check the server console for detailed error messages

**Error: "Failed to send request"**
- Make sure your server is running on port 3000
- Check that the `/api/classify-garbage` endpoint is accessible
- Check browser console for CORS or network errors

### 5. Testing Without API Key

If you don't have an API key yet, the classification will fail with a clear error message. The rest of the app (camera, image upload) will still work.

## How It Works

1. User uploads or captures an image
2. Frontend sends image data to `/api/classify-garbage` endpoint
3. Server forwards the request to Lovable AI Gateway
4. AI analyzes the image and returns classification
5. Server returns the result to the frontend
6. Frontend displays the classification result

## API Endpoint

**POST** `/api/classify-garbage`

**Request Body:**
```json
{
  "imageData": "data:image/jpeg;base64,..."
}
```

**Response:**
```json
{
  "category": "plastic",
  "confidence": 85,
  "description": "A plastic bottle"
}
```

