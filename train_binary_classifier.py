#!/usr/bin/env python3
"""
Script to train a binary garbage classifier (trash vs not trash)
Reorganizes the dataset into binary classes and trains the model
"""

import os
import urllib.request
import zipfile
import shutil
from garbage_classifier import GarbageClassifier
import torch
import torchvision
from torchvision import transforms
from torch.utils.data import DataLoader
import torch.nn as nn

def download_trashnet_dataset():
    """Download TrashNet dataset"""
    print("Downloading TrashNet dataset...")
    
    dataset_url = "https://github.com/garythung/trashnet/raw/master/data/dataset-resized.zip"
    zip_path = "dataset-resized.zip"
    dataset_dir = "dataset"
    
    if os.path.exists(dataset_dir) and os.path.isdir(dataset_dir):
        print(f"✓ Dataset already exists at {dataset_dir}")
        return dataset_dir
    
    try:
        print(f"Downloading from {dataset_url}...")
        print("This may take a few minutes...")
        urllib.request.urlretrieve(dataset_url, zip_path)
        print("✓ Download complete")
        
        print("Extracting dataset...")
        with zipfile.ZipFile(zip_path, 'r') as zip_ref:
            zip_ref.extractall(".")
        print("✓ Extraction complete")
        
        if os.path.exists("dataset-resized"):
            if os.path.exists(dataset_dir):
                shutil.rmtree(dataset_dir)
            os.rename("dataset-resized", dataset_dir)
        
        if os.path.exists(zip_path):
            os.remove(zip_path)
        
        print(f"✓ Dataset ready at {dataset_dir}")
        return dataset_dir
        
    except Exception as e:
        print(f"✗ Failed to download dataset: {e}")
        return None

def organize_binary_dataset(dataset_dir, merge_custom=True):
    """Organize dataset into binary classes: trash vs not_trash"""
    print("\nOrganizing dataset into binary classes (trash vs not_trash)...")
    
    binary_dataset_dir = "dataset_binary"
    train_dir = os.path.join(binary_dataset_dir, "train")
    val_dir = os.path.join(binary_dataset_dir, "val")
    
    # Check if already organized (but allow re-organization to merge custom images)
    if os.path.exists(train_dir) and os.path.exists(val_dir):
        # Check if binary classes exist
        train_trash = os.path.join(train_dir, "trash")
        train_not_trash = os.path.join(train_dir, "not_trash")
        if os.path.exists(train_trash) and os.path.exists(train_not_trash):
            if not merge_custom:
                print("✓ Binary dataset already organized")
                return train_dir, val_dir
            else:
                print("⚠ Binary dataset exists. Will merge custom images if available.")
                # Don't return, continue to organize and merge
    
    # Create directories
    os.makedirs(train_dir, exist_ok=True)
    os.makedirs(val_dir, exist_ok=True)
    
    # Binary class directories
    train_trash_dir = os.path.join(train_dir, "trash")
    train_not_trash_dir = os.path.join(train_dir, "not_trash")
    val_trash_dir = os.path.join(val_dir, "trash")
    val_not_trash_dir = os.path.join(val_dir, "not_trash")
    
    os.makedirs(train_trash_dir, exist_ok=True)
    os.makedirs(train_not_trash_dir, exist_ok=True)
    os.makedirs(val_trash_dir, exist_ok=True)
    os.makedirs(val_not_trash_dir, exist_ok=True)
    
    # Recyclable classes (not trash)
    recyclable_classes = ['cardboard', 'glass', 'metal', 'paper', 'plastic']
    trash_class = 'trash'
    
    # Process recyclable classes -> not_trash
    not_trash_count = {'train': 0, 'val': 0}
    for class_name in recyclable_classes:
        class_path = os.path.join(dataset_dir, class_name)
        if os.path.exists(class_path):
            images = [f for f in os.listdir(class_path) 
                     if f.lower().endswith(('.jpg', '.jpeg', '.png'))]
            
            # Split 80/20
            split_idx = int(len(images) * 0.8)
            train_images = images[:split_idx]
            val_images = images[split_idx:]
            
            # Copy to not_trash directories
            for img in train_images:
                src = os.path.join(class_path, img)
                dst = os.path.join(train_not_trash_dir, f"{class_name}_{img}")
                shutil.copy2(src, dst)
                not_trash_count['train'] += 1
            
            for img in val_images:
                src = os.path.join(class_path, img)
                dst = os.path.join(val_not_trash_dir, f"{class_name}_{img}")
                shutil.copy2(src, dst)
                not_trash_count['val'] += 1
            
            print(f"  {class_name}: {len(train_images)} train, {len(val_images)} val → not_trash")
    
    # Process trash class -> trash
    trash_count = {'train': 0, 'val': 0}
    trash_path = os.path.join(dataset_dir, trash_class)
    if os.path.exists(trash_path):
        images = [f for f in os.listdir(trash_path) 
                 if f.lower().endswith(('.jpg', '.jpeg', '.png'))]
        
        split_idx = int(len(images) * 0.8)
        train_images = images[:split_idx]
        val_images = images[split_idx:]
        
        for img in train_images:
            src = os.path.join(trash_path, img)
            dst = os.path.join(train_trash_dir, img)
            shutil.copy2(src, dst)
            trash_count['train'] += 1
        
        for img in val_images:
            src = os.path.join(trash_path, img)
            dst = os.path.join(val_trash_dir, img)
            shutil.copy2(src, dst)
            trash_count['val'] += 1
        
        print(f"  {trash_class}: {len(train_images)} train, {len(val_images)} val → trash")
    
    print(f"\n✓ Binary dataset organized:")
    print(f"  Train: {not_trash_count['train']} not_trash, {trash_count['train']} trash")
    print(f"  Val: {not_trash_count['val']} not_trash, {trash_count['val']} trash")
    
    # Merge custom images if available
    custom_trash_dir = "custom_images/trash"
    custom_not_trash_dir = "custom_images/not_trash"
    
    custom_trash_count = 0
    custom_not_trash_count = 0
    
    if os.path.exists(custom_trash_dir):
        custom_trash_images = [f for f in os.listdir(custom_trash_dir) 
                              if f.lower().endswith(('.jpg', '.jpeg', '.png'))]
        if custom_trash_images:
            split_idx = int(len(custom_trash_images) * 0.8)
            train_imgs = custom_trash_images[:split_idx]
            val_imgs = custom_trash_images[split_idx:]
            
            for img in train_imgs:
                src = os.path.join(custom_trash_dir, img)
                dst = os.path.join(train_trash_dir, f"custom_{img}")
                if not os.path.exists(dst):
                    shutil.copy2(src, dst)
                    custom_trash_count += 1
            
            for img in val_imgs:
                src = os.path.join(custom_trash_dir, img)
                dst = os.path.join(val_trash_dir, f"custom_{img}")
                if not os.path.exists(dst):
                    shutil.copy2(src, dst)
                    custom_trash_count += 1
    
    if os.path.exists(custom_not_trash_dir):
        custom_not_trash_images = [f for f in os.listdir(custom_not_trash_dir) 
                                   if f.lower().endswith(('.jpg', '.jpeg', '.png'))]
        if custom_not_trash_images:
            split_idx = int(len(custom_not_trash_images) * 0.8)
            train_imgs = custom_not_trash_images[:split_idx]
            val_imgs = custom_not_trash_images[split_idx:]
            
            for img in train_imgs:
                src = os.path.join(custom_not_trash_dir, img)
                dst = os.path.join(train_not_trash_dir, f"custom_{img}")
                if not os.path.exists(dst):
                    shutil.copy2(src, dst)
                    custom_not_trash_count += 1
            
            for img in val_imgs:
                src = os.path.join(custom_not_trash_dir, img)
                dst = os.path.join(val_not_trash_dir, f"custom_{img}")
                if not os.path.exists(dst):
                    shutil.copy2(src, dst)
                    custom_not_trash_count += 1
    
    if custom_trash_count > 0 or custom_not_trash_count > 0:
        print(f"\n✓ Merged custom images:")
        print(f"  Added {custom_trash_count} custom trash images")
        print(f"  Added {custom_not_trash_count} custom recyclable images")
    
    # Final count
    final_trash_train = len([f for f in os.listdir(train_trash_dir) 
                            if os.path.isfile(os.path.join(train_trash_dir, f))])
    final_not_trash_train = len([f for f in os.listdir(train_not_trash_dir) 
                                 if os.path.isfile(os.path.join(train_not_trash_dir, f))])
    final_trash_val = len([f for f in os.listdir(val_trash_dir) 
                          if os.path.isfile(os.path.join(val_trash_dir, f))])
    final_not_trash_val = len([f for f in os.listdir(val_not_trash_dir) 
                               if os.path.isfile(os.path.join(val_not_trash_dir, f))])
    
    print(f"\nFinal dataset count:")
    print(f"  Train: {final_not_trash_train} not_trash, {final_trash_train} trash")
    print(f"  Val: {final_not_trash_val} not_trash, {final_trash_val} trash")
    
    return train_dir, val_dir

def train_binary_model():
    """Train the binary garbage classifier"""
    print("\n" + "="*60)
    print("Training Binary Garbage Classifier (Trash vs Not Trash)")
    print("="*60)
    
    # Download dataset
    dataset_dir = download_trashnet_dataset()
    if not dataset_dir:
        print("\n✗ Cannot proceed without dataset")
        return False
    
    # Organize into binary classes
    train_dir, val_dir = organize_binary_dataset(dataset_dir)
    
    if not os.path.exists(train_dir) or not os.path.exists(val_dir):
        print("\n✗ Binary dataset directories not found")
        return False
    
    # Initialize binary classifier (2 classes)
    print("\nInitializing binary classifier...")
    device = 'cuda' if torch.cuda.is_available() else 'mps' if torch.backends.mps.is_available() else 'cpu'
    print(f"Using device: {device}")
    
    # Create binary classifier
    classifier = GarbageClassifier(num_classes=2, device=device)
    # Override class names for binary classification
    classifier.class_names = ['not_trash', 'trash']  # Order: [0=not_trash, 1=trash]
    
    # Train the model
    print("\nStarting training...")
    print("This will take some time...")
    
    try:
        history = classifier.train(
            train_data_dir=train_dir,
            val_data_dir=val_dir,
            epochs=25,  # More epochs for binary classification
            batch_size=32
        )
        
        # Save the trained model
        model_path = 'garbage_classifier_binary.pth'
        classifier.save_model(model_path)
        
        print(f"\n✓ Training complete!")
        print(f"✓ Model saved to {model_path}")
        print(f"\nFinal validation accuracy: {history['accuracy'][-1]:.2f}%")
        print(f"Final validation loss: {history['val_loss'][-1]:.4f}")
        
        # Show training history
        print("\nTraining History:")
        print(f"  Best accuracy: {max(history['accuracy']):.2f}%")
        print(f"  Best validation accuracy: {max(history['accuracy']):.2f}%")
        
        return True
        
    except Exception as e:
        print(f"\n✗ Training failed: {e}")
        import traceback
        traceback.print_exc()
        return False

if __name__ == "__main__":
    import sys
    
    print("="*60)
    print("Binary Garbage Classifier Training Script")
    print("="*60)
    print()
    print("This script will:")
    print("  1. Download the TrashNet dataset (if needed)")
    print("  2. Reorganize into binary classes:")
    print("     - trash → trash")
    print("     - cardboard, glass, metal, paper, plastic → not_trash")
    print("  3. Train a binary classifier (2 classes)")
    print("  4. Save the model as garbage_classifier_binary.pth")
    print()
    print("Note: This will create a new model specifically for binary classification")
    print("      which should be more accurate than converting a 6-class model.")
    print()
    
    response = input("Continue? (y/n): ")
    if response.lower() != 'y':
        print("Aborted.")
        sys.exit(0)
    
    if train_binary_model():
        print("\n✓ All done! Your binary classifier is ready to use.")
        print("\nTo use this model, update classify_server.py to:")
        print("  1. Load 'garbage_classifier_binary.pth' instead of 'garbage_classifier.pth'")
        print("  2. Use classifier with num_classes=2")
        print("  3. Update classification logic to use binary predictions directly")
    else:
        print("\n✗ Training failed. Please check the errors above.")
        sys.exit(1)

