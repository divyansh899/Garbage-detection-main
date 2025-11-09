import os
import urllib.request
import zipfile

# Create models directory if it doesn't exist
os.makedirs('models', exist_ok=True)

# URL to a pre-trained garbage classification model (example URL, replace with actual model URL)
MODEL_URL = "https://github.com/garythung/trashnet/releases/download/data/trashnet_mobilenetv2.h5"
MODEL_PATH = "models/custom_garbage.h5"

print("Downloading pre-trained model...")
try:
    urllib.request.urlretrieve(MODEL_URL, MODEL_PATH)
    print(f"Model downloaded successfully to {MODEL_PATH}")
except Exception as e:
    print(f"Error downloading model: {e}")
    print("\nAlternative solution:")
    print("1. Download a garbage classification model (e.g., from https://github.com/garythung/trashnet)")
    print(f"2. Save it as 'custom_garbage.h5' in the 'models' directory")
    print("3. Restart the classification server")
