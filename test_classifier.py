#!/usr/bin/env python3
"""
Test script to diagnose classification issues
"""

import sys
import cv2
import numpy as np
from garbage_classifier import GarbageClassifier
import torch

def test_classifier():
    """Test the classifier with different inputs"""
    print("="*60)
    print("Classifier Diagnostic Test")
    print("="*60)
    
    # Load classifier
    print("\n1. Loading classifier...")
    classifier = GarbageClassifier()
    classifier.load_model('garbage_classifier.pth')
    print(f"   Device: {classifier.device}")
    print(f"   Classes: {classifier.class_names}")
    
    # Test 1: Random image
    print("\n2. Test 1: Random noise image")
    random_img = np.random.randint(0, 255, (224, 224, 3), dtype=np.uint8)
    result = classifier.predict(random_img)
    print(f"   Prediction: {result['class']}")
    print(f"   Confidence: {result['confidence']:.4f}")
    print("   All probabilities:")
    for cls, prob in sorted(result['all_predictions'].items(), key=lambda x: x[1], reverse=True):
        print(f"     {cls}: {prob:.4f} ({prob*100:.2f}%)")
    
    # Test 2: Solid color images (to see if model has learned features)
    print("\n3. Test 2: Solid color images")
    colors = {
        'red': (0, 0, 255),
        'green': (0, 255, 0),
        'blue': (255, 0, 0),
        'white': (255, 255, 255),
        'black': (0, 0, 0)
    }
    
    for color_name, color in colors.items():
        solid_img = np.full((224, 224, 3), color, dtype=np.uint8)
        result = classifier.predict(solid_img)
        print(f"   {color_name}: {result['class']} ({result['confidence']:.4f})")
    
    # Test 3: Check if model is actually using trained weights
    print("\n4. Checking model weights...")
    fc_weights = classifier.model.fc[4].weight.data
    print(f"   FC layer output shape: {fc_weights.shape}")
    print(f"   FC layer weight stats: min={fc_weights.min():.4f}, max={fc_weights.max():.4f}, mean={fc_weights.mean():.4f}")
    
    # Check if weights are all zeros or very small (untrained)
    if torch.abs(fc_weights).max() < 0.01:
        print("   ⚠ WARNING: FC layer weights are very small - model may not be trained!")
    else:
        print("   ✓ FC layer weights look reasonable")
    
    # Test 4: Check prediction distribution
    print("\n5. Testing prediction distribution (10 random images)...")
    predictions = []
    for i in range(10):
        test_img = np.random.randint(0, 255, (224, 224, 3), dtype=np.uint8)
        result = classifier.predict(test_img)
        predictions.append(result['class'])
    
    from collections import Counter
    pred_counts = Counter(predictions)
    print("   Prediction distribution:")
    for cls, count in pred_counts.most_common():
        print(f"     {cls}: {count}/10 ({count*10}%)")
    
    # Check if always predicting same class
    if len(pred_counts) == 1:
        print("   ⚠ WARNING: Model always predicts the same class!")
        print("   This suggests the model may not be working correctly.")
    else:
        print("   ✓ Model shows variation in predictions")
    
    print("\n" + "="*60)
    print("Diagnostic complete!")
    print("="*60)

if __name__ == "__main__":
    test_classifier()

