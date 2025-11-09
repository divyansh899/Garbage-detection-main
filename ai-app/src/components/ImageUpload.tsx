import { useState, useCallback } from "react";
import { Upload, Image as ImageIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface ImageUploadProps {
  onImageSelect: (imageData: string) => void;
  isProcessing: boolean;
}

export const ImageUpload = ({ onImageSelect, isProcessing }: ImageUploadProps) => {
  const [isDragging, setIsDragging] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);

  const handleFile = useCallback((file: File) => {
    if (!file.type.startsWith('image/')) {
      return;
    }

    const reader = new FileReader();
    reader.onloadend = () => {
      const result = reader.result as string;
      
      // Compress and resize image to reduce payload size
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        
        if (!ctx) {
          setPreview(result);
          onImageSelect(result);
          return;
        }
        
        // Resize to max 1920x1920 to reduce payload size
        const maxDimension = 1920;
        let width = img.width;
        let height = img.height;
        
        if (width > maxDimension || height > maxDimension) {
          if (width > height) {
            width = maxDimension;
            height = (img.height * maxDimension) / img.width;
          } else {
            height = maxDimension;
            width = (img.width * maxDimension) / img.height;
          }
        }
        
        canvas.width = width;
        canvas.height = height;
        ctx.drawImage(img, 0, 0, width, height);
        
        // Convert to base64 with reduced quality (0.7) to reduce payload size
        const compressedData = canvas.toDataURL('image/jpeg', 0.7);
        setPreview(compressedData);
        onImageSelect(compressedData);
      };
      img.src = result;
    };
    reader.readAsDataURL(file);
  }, [onImageSelect]);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  }, [handleFile]);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback(() => {
    setIsDragging(false);
  }, []);

  const handleFileInput = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleFile(file);
  }, [handleFile]);

  return (
    <div className="w-full max-w-2xl mx-auto">
      {!preview ? (
        <div
          onDrop={handleDrop}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          className={cn(
            "relative border-2 border-dashed rounded-2xl p-12 transition-all",
            isDragging 
              ? "border-primary bg-primary/5 scale-105" 
              : "border-border bg-card hover:border-primary/50",
            "cursor-pointer group"
          )}
        >
          <input
            type="file"
            accept="image/*"
            onChange={handleFileInput}
            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
            disabled={isProcessing}
          />
          <div className="flex flex-col items-center justify-center text-center space-y-4">
            <div className="p-6 rounded-full bg-primary/10 group-hover:bg-primary/20 transition-colors">
              <Upload className="w-12 h-12 text-primary" />
            </div>
            <div>
              <h3 className="text-xl font-semibold mb-2">Upload Garbage Image</h3>
              <p className="text-muted-foreground">
                Drag & drop or click to select an image
              </p>
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-4 animate-fade-in">
          <div className="relative rounded-2xl overflow-hidden bg-muted shadow-glow">
            <img 
              src={preview} 
              alt="Uploaded garbage" 
              className="w-full h-auto max-h-96 object-contain"
            />
            <div className="absolute top-4 right-4">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  setPreview(null);
                }}
                disabled={isProcessing}
              >
                <ImageIcon className="w-4 h-4 mr-2" />
                Change Image
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
