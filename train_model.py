#!/usr/bin/env python3
"""
Script to train the garbage classifier on TrashNet dataset
Downloads the dataset and trains the model
"""

import os
import urllib.request
import zipfile
import shutil
from garbage_classifier import GarbageClassifier
import torch

def download_trashnet_dataset():
    """Download TrashNet dataset"""
    print("Downloading TrashNet dataset...")
    
    # TrashNet dataset URL (from GitHub)
    dataset_url = "https://github.com/garythung/trashnet/raw/master/data/dataset-resized.zip"
    zip_path = "dataset-resized.zip"
    dataset_dir = "dataset"
    
    # Check if dataset already exists
    if os.path.exists(dataset_dir) and os.path.isdir(dataset_dir):
        print(f"✓ Dataset already exists at {dataset_dir}")
        return dataset_dir
    
    try:
        print(f"Downloading from {dataset_url}...")
        print("This may take a few minutes...")
        urllib.request.urlretrieve(dataset_url, zip_path)
        print("✓ Download complete")
        
        # Extract the zip file
        print("Extracting dataset...")
        with zipfile.ZipFile(zip_path, 'r') as zip_ref:
            zip_ref.extractall(".")
        print("✓ Extraction complete")
        
        # Rename to standard directory name
        if os.path.exists("dataset-resized"):
            if os.path.exists(dataset_dir):
                shutil.rmtree(dataset_dir)
            os.rename("dataset-resized", dataset_dir)
        
        # Clean up zip file
        if os.path.exists(zip_path):
            os.remove(zip_path)
        
        print(f"✓ Dataset ready at {dataset_dir}")
        return dataset_dir
        
    except Exception as e:
        print(f"✗ Failed to download dataset: {e}")
        print("\nYou can manually download the dataset from:")
        print("https://github.com/garythung/trashnet")
        print("Extract it and organize as:")
        print("  dataset/")
        print("    train/")
        print("      cardboard/")
        print("      glass/")
        print("      metal/")
        print("      paper/")
        print("      plastic/")
        print("      trash/")
        print("    val/")
        print("      (same structure)")
        return None

def organize_dataset(dataset_dir):
    """Organize dataset into train/val splits"""
    print("\nOrganizing dataset into train/val splits...")
    
    train_dir = os.path.join(dataset_dir, "train")
    val_dir = os.path.join(dataset_dir, "val")
    
    # Check if already organized
    if os.path.exists(train_dir) and os.path.exists(val_dir):
        print("✓ Dataset already organized")
        return train_dir, val_dir
    
    # Create train and val directories
    os.makedirs(train_dir, exist_ok=True)
    os.makedirs(val_dir, exist_ok=True)
    
    # Expected class names
    classes = ['cardboard', 'glass', 'metal', 'paper', 'plastic', 'trash']
    
    # Check if classes exist in root
    for class_name in classes:
        class_path = os.path.join(dataset_dir, class_name)
        if os.path.exists(class_path):
            # Create class directories in train and val
            train_class_dir = os.path.join(train_dir, class_name)
            val_class_dir = os.path.join(val_dir, class_name)
            os.makedirs(train_class_dir, exist_ok=True)
            os.makedirs(val_class_dir, exist_ok=True)
            
            # Get all images for this class
            images = [f for f in os.listdir(class_path) if f.lower().endswith(('.jpg', '.jpeg', '.png'))]
            
            # Split 80/20
            split_idx = int(len(images) * 0.8)
            train_images = images[:split_idx]
            val_images = images[split_idx:]
            
            # Copy to train
            for img in train_images:
                src = os.path.join(class_path, img)
                dst = os.path.join(train_class_dir, img)
                shutil.copy2(src, dst)
            
            # Copy to val
            for img in val_images:
                src = os.path.join(class_path, img)
                dst = os.path.join(val_class_dir, img)
                shutil.copy2(src, dst)
            
            print(f"  {class_name}: {len(train_images)} train, {len(val_images)} val")
    
    print("✓ Dataset organized")
    return train_dir, val_dir

def train_model():
    """Train the garbage classifier"""
    print("\n" + "="*60)
    print("Training Garbage Classifier")
    print("="*60)
    
    # Download and organize dataset
    dataset_dir = download_trashnet_dataset()
    if not dataset_dir:
        print("\n✗ Cannot proceed without dataset")
        return False
    
    train_dir, val_dir = organize_dataset(dataset_dir)
    
    if not os.path.exists(train_dir) or not os.path.exists(val_dir):
        print("\n✗ Dataset directories not found")
        return False
    
    # Initialize classifier
    print("\nInitializing classifier...")
    device = 'cuda' if torch.cuda.is_available() else 'mps' if torch.backends.mps.is_available() else 'cpu'
    print(f"Using device: {device}")
    
    classifier = GarbageClassifier(num_classes=6, device=device)
    
    # Train the model
    print("\nStarting training...")
    print("This will take some time...")
    
    try:
        history = classifier.train(
            train_data_dir=train_dir,
            val_data_dir=val_dir,
            epochs=20,  # Adjust based on your needs
            batch_size=32
        )
        
        # Save the trained model
        model_path = 'garbage_classifier.pth'
        classifier.save_model(model_path)
        
        print(f"\n✓ Training complete!")
        print(f"✓ Model saved to {model_path}")
        print(f"\nFinal validation accuracy: {history['accuracy'][-1]:.2f}%")
        
        return True
        
    except Exception as e:
        print(f"\n✗ Training failed: {e}")
        import traceback
        traceback.print_exc()
        return False

if __name__ == "__main__":
    import sys
    
    print("="*60)
    print("Garbage Classifier Training Script")
    print("="*60)
    print()
    print("This script will:")
    print("  1. Download the TrashNet dataset")
    print("  2. Organize it into train/val splits")
    print("  3. Train the model")
    print("  4. Save the trained model as garbage_classifier.pth")
    print()
    
    response = input("Continue? (y/n): ")
    if response.lower() != 'y':
        print("Aborted.")
        sys.exit(0)
    
    if train_model():
        print("\n✓ All done! Your model is ready to use.")
    else:
        print("\n✗ Training failed. Please check the errors above.")
        sys.exit(1)

