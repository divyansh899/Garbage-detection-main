#!/usr/bin/env python3
"""
Download and prepare a pre-trained garbage classification model
"""

import os
import torch
import torch.nn as nn
from torchvision import models
from garbage_classifier import GarbageClassifier
import urllib.request
import sys

def download_model_from_huggingface():
    """Try to download a compatible model from Hugging Face"""
    print("Attempting to download pre-trained model from Hugging Face...")
    
    # Try the ResNet18 pruned model first (closest match)
    model_urls = [
        "https://huggingface.co/dmedhi/restnet-18-pruned-garbage-classification/resolve/main/pytorch_model.bin",
        "https://huggingface.co/ahmzakif/TrashNet-Classification/resolve/main/pytorch_model.bin"
    ]
    
    for url in model_urls:
        try:
            print(f"Trying to download from: {url}")
            urllib.request.urlretrieve(url, "garbage_classifier_temp.pth")
            print("✓ Model downloaded successfully")
            return True
        except Exception as e:
            print(f"✗ Failed to download from {url}: {e}")
            continue
    
    return False

def create_and_train_quick_model():
    """Create a model using transfer learning from ImageNet"""
    print("\n" + "="*60)
    print("Creating a model with ImageNet pre-trained weights...")
    print("="*60)
    
    # Initialize classifier (this uses ImageNet pre-trained ResNet18)
    classifier = GarbageClassifier(num_classes=6)
    
    # The model is already initialized with ImageNet weights
    # While not specifically trained on garbage, it has good feature extraction
    print("✓ Model initialized with ImageNet pre-trained weights")
    print("  Note: This model uses ImageNet features but hasn't been fine-tuned")
    print("  on garbage classification. For best results, train on garbage dataset.")
    
    # Save the model
    model_path = 'garbage_classifier.pth'
    classifier.save_model(model_path)
    print(f"✓ Model saved to {model_path}")
    
    return True

def adapt_downloaded_model():
    """Try to adapt a downloaded model to our architecture"""
    print("\nAttempting to adapt downloaded model...")
    
    try:
        # Load the temporary model
        temp_model = torch.load("garbage_classifier_temp.pth", map_location='cpu')
        
        # Initialize our classifier
        classifier = GarbageClassifier(num_classes=6)
        
        # Try to load the state dict
        if isinstance(temp_model, dict):
            if 'model_state_dict' in temp_model:
                state_dict = temp_model['model_state_dict']
            elif 'state_dict' in temp_model:
                state_dict = temp_model['state_dict']
            else:
                state_dict = temp_model
        else:
            state_dict = temp_model
        
        # Try to load (this might fail if architecture doesn't match)
        try:
            classifier.model.load_state_dict(state_dict, strict=False)
            print("✓ Successfully loaded model weights (some layers may not match)")
        except Exception as e:
            print(f"⚠ Could not load all weights: {e}")
            print("  Using partial weights where possible...")
        
        # Save in our format
        classifier.save_model('garbage_classifier.pth')
        print("✓ Model saved to garbage_classifier.pth")
        
        # Clean up
        if os.path.exists("garbage_classifier_temp.pth"):
            os.remove("garbage_classifier_temp.pth")
        
        return True
        
    except Exception as e:
        print(f"✗ Failed to adapt model: {e}")
        if os.path.exists("garbage_classifier_temp.pth"):
            os.remove("garbage_classifier_temp.pth")
        return False

def main():
    print("="*60)
    print("Garbage Classification Model Downloader")
    print("="*60)
    print()
    
    # Check if model already exists
    if os.path.exists('garbage_classifier.pth'):
        response = input("Model file already exists. Overwrite? (y/n): ")
        if response.lower() != 'y':
            print("Aborted.")
            return
    
    # Try to download a pre-trained model
    downloaded = download_model_from_huggingface()
    
    if downloaded:
        # Try to adapt it
        if adapt_downloaded_model():
            print("\n✓ Successfully downloaded and adapted pre-trained model!")
            return
    
    # If download fails, create a model with ImageNet weights
    print("\n" + "="*60)
    print("Download failed. Creating model with ImageNet pre-trained weights...")
    print("="*60)
    
    if create_and_train_quick_model():
        print("\n✓ Model created successfully!")
        print("\nNote: For best accuracy, you should:")
        print("  1. Download the TrashNet dataset")
        print("  2. Train the model using garbage_classifier.py")
        print("  3. The model will be much more accurate after training")
    else:
        print("\n✗ Failed to create model")
        sys.exit(1)

if __name__ == "__main__":
    main()

