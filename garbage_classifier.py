import os
import numpy as np
import cv2
import torch
import torch.nn as nn
import torch.nn.functional as F
from torchvision import models, transforms
import torchvision
from torch.utils.data import DataLoader, Dataset
from PIL import Image
import matplotlib.pyplot as plt

class GarbageClassifier:
    def __init__(self, num_classes=6, device=None):
        """Initialize the garbage classifier with ResNet18 as base model"""
        self.num_classes = num_classes
        self.device = device or ('cuda' if torch.cuda.is_available() else 'mps' if torch.backends.mps.is_available() else 'cpu')
        self.model = self._build_model()
        self.transform = transforms.Compose([
            transforms.Resize(256),
            transforms.CenterCrop(224),
            transforms.ToTensor(),
            transforms.Normalize(mean=[0.485, 0.456, 0.406], std=[0.229, 0.224, 0.225])
        ])
        self.class_names = ['cardboard', 'glass', 'metal', 'paper', 'plastic', 'trash']
        
    def _build_model(self):
        """Build the ResNet18 based model"""
        # Load the ResNet18 model, pre-trained on ImageNet
        model = models.resnet18(weights='IMAGENET1K_V1')
        
        # Freeze the base model layers
        for param in model.parameters():
            param.requires_grad = False
        
        # Replace the last fully connected layer
        num_ftrs = model.fc.in_features
        model.fc = nn.Sequential(
            nn.Dropout(0.5),
            nn.Linear(num_ftrs, 512),
            nn.ReLU(),
            nn.Dropout(0.5),
            nn.Linear(512, self.num_classes)
        )
        
        return model.to(self.device)
    
    def preprocess_image(self, image):
        """Preprocess the input image for the model"""
        # Ensure image is in the correct format
        if image is None:
            raise ValueError("Image is None")
        
        # Convert BGR to RGB (OpenCV loads in BGR by default)
        if len(image.shape) == 3 and image.shape[2] == 3:
            image = cv2.cvtColor(image, cv2.COLOR_BGR2RGB)
        elif len(image.shape) == 2:
            # Grayscale image, convert to RGB
            image = cv2.cvtColor(image, cv2.COLOR_GRAY2RGB)
        
        # Ensure image is uint8
        if image.dtype != np.uint8:
            if image.max() <= 1.0:
                image = (image * 255).astype(np.uint8)
            else:
                image = image.astype(np.uint8)
        
        # Convert to PIL Image for transformation
        image_pil = Image.fromarray(image)
        
        # Apply transformations
        image_tensor = self.transform(image_pil)
        
        # Add batch dimension
        image_tensor = image_tensor.unsqueeze(0).to(self.device)
        
        return image_tensor
    
    def predict(self, image):
        """Predict the class of the input image"""
        # Set model to evaluation mode
        self.model.eval()
        
        try:
            # Preprocess the image
            input_tensor = self.preprocess_image(image)
            
            # Make prediction
            with torch.no_grad():
                outputs = self.model(input_tensor)
                probabilities = F.softmax(outputs, dim=1)
                confidence, predicted_idx = torch.max(probabilities, 1)
                
            # Get the predicted class and confidence
            class_idx = predicted_idx.item()
            confidence = confidence.item()
            
            # Ensure class_idx is within valid range
            if class_idx >= len(self.class_names) or class_idx < 0:
                print(f"Warning: Invalid class index {class_idx}, using first class")
                class_idx = 0
                confidence = 0.5
            
            class_name = self.class_names[class_idx]
            
            # Get all class probabilities
            all_probs = probabilities.squeeze().cpu().numpy()
            
            # Handle case where probabilities might be a scalar
            if all_probs.ndim == 0:
                all_probs = np.array([all_probs])
            
            # Ensure we have the right number of probabilities
            if len(all_probs) != len(self.class_names):
                print(f"Warning: Mismatch in probabilities length. Expected {len(self.class_names)}, got {len(all_probs)}")
                # Create a default distribution
                all_probs = np.zeros(len(self.class_names))
                all_probs[class_idx] = confidence
            
            all_predictions = {
                name: float(prob) 
                for name, prob in zip(self.class_names, all_probs)
            }
            
            return {
                'class': class_name,
                'confidence': confidence,
                'all_predictions': all_predictions
            }
            
        except Exception as e:
            print(f"Prediction error: {e}")
            import traceback
            traceback.print_exc()
            # Return a default prediction if something goes wrong
            return {
                'class': 'trash',  # Default to 'trash' instead of 'unknown'
                'confidence': 0.5,
                'all_predictions': {name: 1.0/len(self.class_names) for name in self.class_names}
            }
    
    def train(self, train_data_dir, val_data_dir, epochs=10, batch_size=32):
        """Train the model on custom data"""
        # Define data transformations
        train_transform = transforms.Compose([
            transforms.RandomResizedCrop(224),
            transforms.RandomHorizontalFlip(),
            transforms.RandomRotation(20),
            transforms.ColorJitter(brightness=0.2, contrast=0.2, saturation=0.2, hue=0.1),
            transforms.ToTensor(),
            transforms.Normalize(mean=[0.485, 0.456, 0.406], std=[0.229, 0.224, 0.225])
        ])
        
        val_transform = transforms.Compose([
            transforms.Resize(256),
            transforms.CenterCrop(224),
            transforms.ToTensor(),
            transforms.Normalize(mean=[0.485, 0.456, 0.406], std=[0.229, 0.224, 0.225])
        ])
        
        # Load datasets
        train_dataset = torchvision.datasets.ImageFolder(
            root=train_data_dir,
            transform=train_transform
        )
        
        val_dataset = torchvision.datasets.ImageFolder(
            root=val_data_dir,
            transform=val_transform
        )
        
        # Create data loaders
        train_loader = DataLoader(
            train_dataset,
            batch_size=batch_size,
            shuffle=True,
            num_workers=2
        )
        
        val_loader = DataLoader(
            val_dataset,
            batch_size=batch_size,
            shuffle=False,
            num_workers=2
        )
        
        # Define loss function and optimizer
        criterion = nn.CrossEntropyLoss()
        optimizer = torch.optim.Adam(self.model.parameters(), lr=0.001)
        
        # Training loop
        history = {'train_loss': [], 'val_loss': [], 'accuracy': []}
        
        for epoch in range(epochs):
            # Training phase
            self.model.train()
            running_loss = 0.0
            
            for inputs, labels in train_loader:
                inputs = inputs.to(self.device)
                labels = labels.to(self.device)
                
                # Zero the parameter gradients
                optimizer.zero_grad()
                
                # Forward pass
                outputs = self.model(inputs)
                loss = criterion(outputs, labels)
                
                # Backward pass and optimize
                loss.backward()
                optimizer.step()
                
                running_loss += loss.item() * inputs.size(0)
            
            # Calculate training loss
            train_loss = running_loss / len(train_loader.dataset)
            history['train_loss'].append(train_loss)
            
            # Validation phase
            self.model.eval()
            val_loss = 0.0
            correct = 0
            total = 0
            
            with torch.no_grad():
                for inputs, labels in val_loader:
                    inputs = inputs.to(self.device)
                    labels = labels.to(self.device)
                    
                    outputs = self.model(inputs)
                    loss = criterion(outputs, labels)
                    
                    val_loss += loss.item() * inputs.size(0)
                    
                    _, predicted = torch.max(outputs, 1)
                    total += labels.size(0)
                    correct += (predicted == labels).sum().item()
            
            # Calculate validation metrics
            val_loss = val_loss / len(val_loader.dataset)
            accuracy = 100 * correct / total
            
            history['val_loss'].append(val_loss)
            history['accuracy'].append(accuracy)
            
            print(f'Epoch {epoch+1}/{epochs} - Train Loss: {train_loss:.4f}, Val Loss: {val_loss:.4f}, Accuracy: {accuracy:.2f}%')
        
        return history
    
    def save_model(self, model_path):
        """Save the model to a file"""
        torch.save({
            'model_state_dict': self.model.state_dict(),
            'class_names': self.class_names
        }, model_path)
        print(f"Model saved to {model_path}")
    
    def load_model(self, model_path):
        """Load a pre-trained model from a file"""
        checkpoint = torch.load(model_path, map_location=self.device)
        self.model.load_state_dict(checkpoint['model_state_dict'])
        self.class_names = checkpoint.get('class_names', self.class_names)
        self.model.to(self.device)
        self.model.eval()
        print(f"Model loaded from {model_path}")
        return self

# Example usage
if __name__ == "__main__":
    # Initialize the classifier
    device = 'cuda' if torch.cuda.is_available() else 'mps' if torch.backends.mps.is_available() else 'cpu'
    print(f"Using device: {device}")
    
    classifier = GarbageClassifier(device=device)
    
    # Example of loading a pre-trained model
    # classifier.load_model('garbage_classifier.pth')
    
    # Example of training the model
    # history = classifier.train(
    #     train_data_dir='data/train',
    #     val_data_dir='data/validation',
    #     epochs=10,
    #     batch_size=32
    # )
    # classifier.save_model('garbage_classifier.pth')
    
    # Example of making a prediction
    # image = cv2.imread('path_to_image.jpg')
    # prediction = classifier.predict(image)
    # print(f"Predicted class: {prediction['class']} (confidence: {prediction['confidence']:.2f})")
    # print("All predictions:", prediction['all_predictions'])
