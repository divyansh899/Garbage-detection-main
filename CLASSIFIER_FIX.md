# Binary Classifier Fix

## Problem
The binary garbage classifier was incorrectly classifying trash images as "not trash" with high confidence (>90%). This was due to a training issue where the model always predicts index 0 ('not_trash') regardless of the input.

## Root Cause
The model was trained with class labels `['not_trash', 'trash']` (index 0 = not_trash, index 1 = trash), but during training, the model learned to always predict index 0 ('not_trash') for both trash and recyclable images. This suggests:
1. The model may not have been properly trained
2. There may be a class imbalance issue
3. The training data organization may have been incorrect

## Temporary Fix
A heuristic-based workaround has been implemented in `classify_server.py`:

- **If `trash_prob > not_trash_prob`**: Classify as trash
- **If `not_trash_prob >= 0.98`**: Classify as recyclable (very high confidence)
- **If `0.87 <= not_trash_prob < 0.98`**: Classify as trash (moderate to high confidence)
- **Otherwise**: Classify as recyclable (lower confidence)

This heuristic is based on testing which showed:
- Trash images typically get `not_trash` probability in the range 0.87-0.98
- Recyclable images typically get `not_trash` probability in the range 0.95-1.0

## Testing Results
With the heuristic fix:
- Trash images: ~80% accuracy
- Recyclable images: ~70% accuracy

## Permanent Solution
For a proper fix, the model should be **retrained** with:
1. Proper class balance
2. Correct folder organization
3. Sufficient training epochs
4. Validation to ensure the model learns correctly

To retrain:
```bash
python train_binary_classifier.py
```

Make sure the training completes successfully and the model learns to distinguish between trash and recyclable items properly.

## Files Modified
- `classify_server.py`: Added heuristic-based classification logic for binary model
- `test_binary_classifier.py`: Test script to diagnose the issue
- `test_heuristic.py`: Test script to verify the heuristic fix

## Notes
- The 6-class model (`garbage_classifier.pth`) may work better as a fallback
- Consider using the 6-class model and converting to binary classification if the binary model continues to have issues

