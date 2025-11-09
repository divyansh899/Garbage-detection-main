# Adding Custom Images to Training Dataset

This guide explains how to add your own images to improve the binary classifier's accuracy.

## Quick Start

1. **Organize your images:**
   ```
   custom_images/
     trash/          # Put images of actual trash/garbage here
     not_trash/      # Put images of recyclable items here
   ```

2. **Prepare the dataset:**
   ```bash
   python prepare_custom_dataset.py
   ```

3. **Train the model:**
   ```bash
   python train_binary_classifier.py
   ```

## Detailed Steps

### Step 1: Create Directory Structure

The script will create these directories automatically, or you can create them manually:

```bash
mkdir -p custom_images/trash
mkdir -p custom_images/not_trash
```

### Step 2: Add Your Images

**For trash images** (`custom_images/trash/`):
- Images of actual garbage/trash
- Mixed waste
- Items that should go in the trash bin
- Examples: food waste, broken items, non-recyclable materials

**For recyclable images** (`custom_images/not_trash/`):
- Images of recyclable items
- Clean cardboard, paper, plastic, glass, metal
- Items that should be recycled
- Examples: water bottles, cardboard boxes, aluminum cans

### Step 3: Supported Image Formats

- `.jpg` / `.jpeg`
- `.png`
- `.bmp`
- `.tiff`
- `.webp`

### Step 4: Prepare Dataset

Run the preparation script:
```bash
python prepare_custom_dataset.py
```

This will:
- Validate your images
- Show how many images you have
- Merge them with the TrashNet dataset
- Split into train/validation sets (80/20)

### Step 5: Train the Model

Train the binary classifier with your custom dataset:
```bash
python train_binary_classifier.py
```

The script will automatically:
- Download TrashNet dataset (if needed)
- Organize it into binary classes
- Merge your custom images
- Train the model
- Save as `garbage_classifier_binary.pth`

## Tips for Better Results

1. **Quantity**: More images = better accuracy. Aim for at least 50-100 images per class.

2. **Quality**: 
   - Use clear, well-lit images
   - Avoid blurry or dark images
   - Show the item clearly (not partially hidden)

3. **Diversity**:
   - Include different types of trash
   - Include different recyclable materials
   - Vary lighting conditions
   - Vary backgrounds

4. **Balance**: Try to have roughly equal numbers of trash and recyclable images.

5. **Real-world images**: Use images similar to what users will upload (phone photos, various angles, etc.)

## Checking Your Dataset

After running `prepare_custom_dataset.py`, you can check:
```bash
# Check trash images
ls dataset_binary/train/trash/ | wc -l
ls dataset_binary/val/trash/ | wc -l

# Check recyclable images
ls dataset_binary/train/not_trash/ | wc -l
ls dataset_binary/val/not_trash/ | wc -l
```

## Troubleshooting

**Problem**: "No custom images found"
- Make sure images are in `custom_images/trash/` or `custom_images/not_trash/`
- Check that file extensions are supported (.jpg, .png, etc.)

**Problem**: "Invalid image files"
- Some images may be corrupted
- Try opening them in an image viewer
- The script will skip invalid files and continue

**Problem**: Model accuracy not improving
- Add more diverse images
- Ensure images are correctly labeled (trash vs recyclable)
- Check if dataset is balanced
- Try training for more epochs

## Example Workflow

```bash
# 1. Add your images
cp my_trash_images/*.jpg custom_images/trash/
cp my_recyclable_images/*.jpg custom_images/not_trash/

# 2. Validate and prepare
python prepare_custom_dataset.py

# 3. Train
python train_binary_classifier.py

# 4. Test the model
python classify_server.py
```

## Dataset Structure

Final dataset structure:
```
dataset_binary/
  train/
    trash/          # Training trash images
    not_trash/      # Training recyclable images
  val/
    trash/          # Validation trash images
    not_trash/      # Validation recyclable images
```

Custom images are prefixed with `custom_` to distinguish them from TrashNet images.

