# OpenCV Classification Setup Guide

## Overview

The garbage classification now uses OpenCV and TensorFlow instead of external APIs. This runs locally on your machine.

## Setup Instructions

### 1. Install Python Dependencies

```bash
# Install required Python packages
pip install -r requirements.txt

# Or use npm script:
npm run classify:install
```

### 2. Train Your Model (Optional)

If you have a dataset, you can train your own model:

```bash
cd ai-app
python cnn.py
```

This will create a model file at:
- `models/custom_garbage.h5` (H5 format)
- `models/custom_garbage_savedmodel/` (SavedModel format)

### 3. Start the Python Classification Server

```bash
# Start the Python server
python classify_server.py

# Or use npm script:
npm run classify:server
```

The server will start on port 5000 by default.

### 4. Start Your Node.js Server

In a separate terminal:

```bash
npm start
```

### 5. Test the Classification

1. Navigate to: `http://localhost:3000/ai`
2. Upload or capture an image
3. Click "Classify Garbage"
4. The classification will use OpenCV and your trained model

## How It Works

1. **With Trained Model**: If you have a trained model (`models/custom_garbage.h5` or `models/custom_garbage_savedmodel`), it will use TensorFlow to classify images.

2. **Without Model (Fallback)**: If no model is available, it uses OpenCV color analysis as a basic fallback classifier.

## Model Training

To train your own model:

1. **Prepare your dataset**:
   ```
   dataset/
   ├── train/
   │   ├── plastic/
   │   ├── paper/
   │   ├── metal/
   │   ├── organic/
   │   └── other/
   ├── val/
   │   └── (same structure)
   └── test/
       └── (same structure)
   ```

2. **Train the model**:
   ```bash
   cd ai-app
   python cnn.py
   ```

3. **Model will be saved** to `models/custom_garbage.h5`

## Configuration

### Change Python Server Port

Set environment variable:
```bash
export PORT=5000
python classify_server.py
```

### Change from Node.js Server

In `server.js`, you can change:
```javascript
const pythonServerUrl = process.env.PYTHON_SERVER_URL || 'http://localhost:5000';
```

## Troubleshooting

**Error: "Classification service not available"**
- Make sure the Python server is running: `python classify_server.py`
- Check that port 5000 is not in use
- Verify Python dependencies are installed: `pip install -r requirements.txt`

**Error: "No trained model found"**
- This is okay! The system will use OpenCV fallback classification
- To use a trained model, train one with `python cnn.py`

**Error: "Module not found"**
- Install Python dependencies: `pip install -r requirements.txt`
- Make sure you're using Python 3.7+

**Model loading errors**
- Check that the model file exists in the `models/` directory
- Verify the model format matches (H5 or SavedModel)
- Check TensorFlow version compatibility

## Advantages of OpenCV Approach

✅ **No API keys needed** - Runs completely locally
✅ **No internet required** - Works offline
✅ **Privacy** - Images never leave your server
✅ **Customizable** - Train your own model with your data
✅ **Fast** - Local processing is typically faster
✅ **Free** - No API costs

## Next Steps

1. Install Python dependencies
2. (Optional) Train your model with your dataset
3. Start the Python server
4. Start the Node.js server
5. Test classification!

