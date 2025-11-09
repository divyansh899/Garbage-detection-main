#!/usr/bin/env python3
"""
Script to prepare custom dataset for binary classification training
Allows you to add your own images to improve the model
"""

import os
import shutil
from pathlib import Path
import cv2
import numpy as np

def validate_images(image_dir):
    """Validate and list images in a directory"""
    valid_extensions = ('.jpg', '.jpeg', '.png', '.bmp', '.tiff', '.webp')
    images = []
    invalid_files = []
    
    if not os.path.exists(image_dir):
        print(f"⚠ Directory does not exist: {image_dir}")
        return images, invalid_files
    
    for filename in os.listdir(image_dir):
        filepath = os.path.join(image_dir, filename)
        if os.path.isfile(filepath):
            if filename.lower().endswith(valid_extensions):
                # Try to validate image can be read
                try:
                    img = cv2.imread(filepath)
                    if img is not None and img.size > 0:
                        images.append(filename)
                    else:
                        invalid_files.append(filename)
                except Exception as e:
                    invalid_files.append(filename)
            else:
                invalid_files.append(filename)
    
    return images, invalid_files

def prepare_custom_dataset():
    """Prepare custom dataset from user's images"""
    print("="*60)
    print("Custom Dataset Preparation for Binary Classification")
    print("="*60)
    print()
    print("This script helps you organize your custom images for training.")
    print("You need to organize your images into two folders:")
    print("  1. 'custom_trash' - Images of actual trash/garbage")
    print("  2. 'custom_not_trash' - Images of recyclable items")
    print()
    print("The script will then merge them with the TrashNet dataset.")
    print()
    
    # Check for custom image directories
    custom_trash_dir = "custom_images/trash"
    custom_not_trash_dir = "custom_images/not_trash"
    
    print("Checking for custom images...")
    print(f"  Trash images: {custom_trash_dir}")
    print(f"  Recyclable images: {custom_not_trash_dir}")
    print()
    
    # Create directories if they don't exist
    os.makedirs(custom_trash_dir, exist_ok=True)
    os.makedirs(custom_not_trash_dir, exist_ok=True)
    
    # Validate images
    trash_images, trash_invalid = validate_images(custom_trash_dir)
    not_trash_images, not_trash_invalid = validate_images(custom_not_trash_dir)
    
    print(f"Found {len(trash_images)} valid trash images")
    if trash_invalid:
        print(f"  ⚠ {len(trash_invalid)} invalid files in trash folder (will be skipped)")
    
    print(f"Found {len(not_trash_images)} valid recyclable images")
    if not_trash_invalid:
        print(f"  ⚠ {len(not_trash_invalid)} invalid files in recyclable folder (will be skipped)")
    
    if len(trash_images) == 0 and len(not_trash_images) == 0:
        print("\n⚠ No custom images found!")
        print("\nTo add custom images:")
        print(f"  1. Create folder: {custom_trash_dir}")
        print(f"  2. Add trash images to: {custom_trash_dir}")
        print(f"  3. Create folder: {custom_not_trash_dir}")
        print(f"  4. Add recyclable images to: {custom_not_trash_dir}")
        print("\nSupported formats: .jpg, .jpeg, .png, .bmp, .tiff, .webp")
        return False
    
    print("\n✓ Custom images found!")
    print(f"  Total trash images: {len(trash_images)}")
    print(f"  Total recyclable images: {len(not_trash_images)}")
    
    return True

def merge_with_trashnet_dataset():
    """Merge custom images with TrashNet dataset"""
    print("\n" + "="*60)
    print("Merging Custom Images with TrashNet Dataset")
    print("="*60)
    
    # Check if TrashNet dataset exists
    trashnet_dir = "dataset"
    if not os.path.exists(trashnet_dir):
        print("⚠ TrashNet dataset not found. Please run train_binary_classifier.py first")
        print("   or download the dataset manually.")
        return False
    
    # Custom image directories
    custom_trash_dir = "custom_images/trash"
    custom_not_trash_dir = "custom_images/not_trash"
    
    # Binary dataset directory (where merged dataset will go)
    binary_dataset_dir = "dataset_binary"
    train_dir = os.path.join(binary_dataset_dir, "train")
    val_dir = os.path.join(binary_dataset_dir, "val")
    
    train_trash_dir = os.path.join(train_dir, "trash")
    train_not_trash_dir = os.path.join(train_dir, "not_trash")
    val_trash_dir = os.path.join(val_dir, "trash")
    val_not_trash_dir = os.path.join(val_dir, "not_trash")
    
    # Create directories
    os.makedirs(train_trash_dir, exist_ok=True)
    os.makedirs(train_not_trash_dir, exist_ok=True)
    os.makedirs(val_trash_dir, exist_ok=True)
    os.makedirs(val_not_trash_dir, exist_ok=True)
    
    # Get custom images
    custom_trash_images, _ = validate_images(custom_trash_dir)
    custom_not_trash_images, _ = validate_images(custom_not_trash_dir)
    
    # Check if binary dataset already exists
    existing_trash_train = len(os.listdir(train_trash_dir)) if os.path.exists(train_trash_dir) else 0
    existing_not_trash_train = len(os.listdir(train_not_trash_dir)) if os.path.exists(train_not_trash_dir) else 0
    
    if existing_trash_train > 0 or existing_not_trash_train > 0:
        print(f"Found existing binary dataset:")
        print(f"  Train trash: {existing_trash_train} images")
        print(f"  Train recyclable: {existing_not_trash_train} images")
        response = input("\nMerge custom images with existing dataset? (y/n): ")
        if response.lower() != 'y':
            print("Aborted.")
            return False
    
    # Copy custom trash images (80% train, 20% val)
    print("\nAdding custom trash images...")
    if custom_trash_images:
        split_idx = int(len(custom_trash_images) * 0.8)
        train_images = custom_trash_images[:split_idx]
        val_images = custom_trash_images[split_idx:]
        
        for img in train_images:
            src = os.path.join(custom_trash_dir, img)
            dst = os.path.join(train_trash_dir, f"custom_{img}")
            if not os.path.exists(dst):  # Don't overwrite
                shutil.copy2(src, dst)
        
        for img in val_images:
            src = os.path.join(custom_trash_dir, img)
            dst = os.path.join(val_trash_dir, f"custom_{img}")
            if not os.path.exists(dst):  # Don't overwrite
                shutil.copy2(src, dst)
        
        print(f"  Added {len(train_images)} to train, {len(val_images)} to val")
    else:
        print("  No custom trash images to add")
    
    # Copy custom recyclable images (80% train, 20% val)
    print("\nAdding custom recyclable images...")
    if custom_not_trash_images:
        split_idx = int(len(custom_not_trash_images) * 0.8)
        train_images = custom_not_trash_images[:split_idx]
        val_images = custom_not_trash_images[split_idx:]
        
        for img in train_images:
            src = os.path.join(custom_not_trash_dir, img)
            dst = os.path.join(train_not_trash_dir, f"custom_{img}")
            if not os.path.exists(dst):  # Don't overwrite
                shutil.copy2(src, dst)
        
        for img in val_images:
            src = os.path.join(custom_not_trash_dir, img)
            dst = os.path.join(val_not_trash_dir, f"custom_{img}")
            if not os.path.exists(dst):  # Don't overwrite
                shutil.copy2(src, dst)
        
        print(f"  Added {len(train_images)} to train, {len(val_images)} to val")
    else:
        print("  No custom recyclable images to add")
    
    # Count final dataset
    final_trash_train = len([f for f in os.listdir(train_trash_dir) if os.path.isfile(os.path.join(train_trash_dir, f))])
    final_trash_val = len([f for f in os.listdir(val_trash_dir) if os.path.isfile(os.path.join(val_trash_dir, f))])
    final_not_trash_train = len([f for f in os.listdir(train_not_trash_dir) if os.path.isfile(os.path.join(train_not_trash_dir, f))])
    final_not_trash_val = len([f for f in os.listdir(val_not_trash_dir) if os.path.isfile(os.path.join(val_not_trash_dir, f))])
    
    print("\n" + "="*60)
    print("Dataset Summary")
    print("="*60)
    print(f"Train set:")
    print(f"  Trash: {final_trash_train} images")
    print(f"  Recyclable: {final_not_trash_train} images")
    print(f"  Total: {final_trash_train + final_not_trash_train} images")
    print()
    print(f"Validation set:")
    print(f"  Trash: {final_trash_val} images")
    print(f"  Recyclable: {final_not_trash_val} images")
    print(f"  Total: {final_trash_val + final_not_trash_val} images")
    print()
    print(f"Overall:")
    print(f"  Trash: {final_trash_train + final_trash_val} images")
    print(f"  Recyclable: {final_not_trash_train + final_not_trash_val} images")
    print(f"  Total: {final_trash_train + final_trash_val + final_not_trash_train + final_not_trash_val} images")
    
    print("\n✓ Dataset prepared successfully!")
    print(f"\nDataset location: {binary_dataset_dir}")
    print("You can now train the model using:")
    print("  python train_binary_classifier.py")
    
    return True

if __name__ == "__main__":
    import sys
    
    print("="*60)
    print("Custom Dataset Preparation Tool")
    print("="*60)
    print()
    
    # Step 1: Check for custom images
    if not prepare_custom_dataset():
        print("\nNo custom images found. Creating sample directory structure...")
        os.makedirs("custom_images/trash", exist_ok=True)
        os.makedirs("custom_images/not_trash", exist_ok=True)
        print("\n✓ Created directories:")
        print("  - custom_images/trash/")
        print("  - custom_images/not_trash/")
        print("\nPlease add your images to these folders and run this script again.")
        sys.exit(0)
    
    # Step 2: Merge with TrashNet
    print("\n" + "="*60)
    response = input("Ready to merge with TrashNet dataset? (y/n): ")
    if response.lower() != 'y':
        print("Aborted.")
        sys.exit(0)
    
    if merge_with_trashnet_dataset():
        print("\n✓ All done!")
    else:
        print("\n✗ Failed to prepare dataset.")
        sys.exit(1)

