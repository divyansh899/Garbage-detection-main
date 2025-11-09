import { useState } from "react";
import { Recycle, Sparkles, Upload, Camera } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { ImageUpload } from "@/components/ImageUpload";
import { CameraCapture } from "@/components/CameraCapture";
import { ClassificationResult } from "@/components/ClassificationResult";
import { useToast } from "@/hooks/use-toast";

const Index = () => {
  const [imageData, setImageData] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [result, setResult] = useState<{
    category: string;
    confidence: number;
    description?: string;
  } | null>(null);
  const { toast } = useToast();

  const handleClassify = async () => {
    if (!imageData) {
      toast({
        title: "No Image",
        description: "Please upload or capture an image first.",
        variant: "destructive",
      });
      return;
    }

    setIsProcessing(true);
    setResult(null);

    try {
      console.log('Starting classification...', { imageDataLength: imageData.length });
      
      const response = await fetch('/api/classify-garbage', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ imageData })
      });

      console.log('Classification response status:', response.status);

      if (!response.ok) {
        let errorData;
        try {
          errorData = await response.json();
        } catch (e) {
          errorData = { 
            error: `HTTP ${response.status}: ${response.statusText}`,
            description: `Server returned error ${response.status}`
          };
        }
        
        // Use description if available, otherwise use error message
        const errorMessage = errorData.description || errorData.error || `HTTP ${response.status}: ${response.statusText}`;
        throw new Error(errorMessage);
      }

      const data = await response.json();
      console.log('Classification response data:', data);

      if (!data) {
        throw new Error('No data received from classification service');
      }

      // Handle error response from service
      // Only treat as error if category is 'error' (not just if error field exists)
      if (data.error && data.category === 'error') {
        // Use description if available for better user experience
        const errorMessage = data.description || data.error;
        throw new Error(errorMessage);
      }

      // Validate response structure
      if (!data.category || typeof data.confidence !== 'number') {
        console.error('Invalid response format:', data);
        // If we have an error field but no category, treat as error
        if (data.error) {
          throw new Error(data.description || data.error || 'Invalid response format from classification service');
        }
        throw new Error('Invalid response format from classification service');
      }

      setResult(data);
      toast({
        title: "Classification Complete!",
        description: `Identified as ${data.category} with ${Math.round(data.confidence)}% confidence`,
      });
    } catch (error) {
      console.error('Classification error:', error);
      console.error('Error details:', {
        message: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined
      });
      
      let errorMessage = 'Unknown error occurred';
      if (error instanceof Error) {
        errorMessage = error.message;
      } else if (typeof error === 'string') {
        errorMessage = error;
      } else if (error && typeof error === 'object' && 'message' in error) {
        errorMessage = String(error.message);
      }
      
      // Provide more helpful error messages
      if (errorMessage.includes('not running') || 
          errorMessage.includes('not available') || 
          errorMessage.includes('ECONNREFUSED') ||
          errorMessage.includes('service not available')) {
        errorMessage = 'Python OpenCV server is not running. Please start it with: python classify_server.py or npm run classify:server';
      } else if (errorMessage.includes('timeout') || errorMessage.includes('timed out')) {
        errorMessage = 'Request timed out. The Python server may be slow or unresponsive. Please try again or start the Python server with: python classify_server.py';
      } else if (!errorMessage || errorMessage === 'Unknown error occurred') {
        errorMessage = 'Failed to classify the image. Please check that the Python server is running (python classify_server.py) and try again.';
      }
      
      toast({
        title: "Classification Failed",
        description: errorMessage,
        variant: "destructive",
      });
      setResult(null);
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-background via-muted/20 to-background">
      {/* Hero Section */}
      <header className="container mx-auto px-4 pt-16 pb-8 text-center">
        <div className="inline-flex items-center justify-center p-3 bg-primary/10 rounded-full mb-6 animate-fade-in">
          <Recycle className="w-8 h-8 text-primary" />
        </div>
        <h1 className="text-5xl md:text-6xl font-bold mb-4 bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent animate-fade-in">
          AI Garbage Classifier
        </h1>
        <p className="text-xl text-muted-foreground max-w-2xl mx-auto mb-8 animate-fade-in">
          Upload an image or use your live camera to capture garbage and let AI identify whether it's plastic, paper, metal, organic, or other recyclable material.
        </p>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 pb-16">
        <div className="space-y-8">
          <Tabs defaultValue="upload" className="w-full max-w-2xl mx-auto">
            <TabsList className="grid w-full grid-cols-2 mb-6 h-12">
              <TabsTrigger value="upload" className="flex items-center justify-center gap-2 text-base">
                <Upload className="w-5 h-5" />
                Upload Image
              </TabsTrigger>
              <TabsTrigger value="camera" className="flex items-center justify-center gap-2 text-base">
                <Camera className="w-5 h-5" />
                Live Camera
              </TabsTrigger>
            </TabsList>
            
            <TabsContent value="upload">
              <ImageUpload 
                onImageSelect={setImageData} 
                isProcessing={isProcessing}
              />
            </TabsContent>
            
            <TabsContent value="camera">
              <CameraCapture 
                onImageCapture={setImageData} 
                isProcessing={isProcessing}
              />
            </TabsContent>
          </Tabs>

          {imageData && !result && (
            <div className="flex justify-center animate-fade-in">
              <Button
                size="lg"
                onClick={handleClassify}
                disabled={isProcessing}
                className="px-8 py-6 text-lg font-semibold shadow-glow hover:scale-105 transition-all"
              >
                {isProcessing ? (
                  <>
                    <div className="mr-2 h-5 w-5 animate-spin rounded-full border-2 border-background border-t-transparent" />
                    Analyzing...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-5 h-5 mr-2" />
                    Classify Garbage
                  </>
                )}
              </Button>
            </div>
          )}

          {result && (
            <div className="max-w-2xl mx-auto">
              <ClassificationResult
                category={result.category}
                confidence={result.confidence}
                description={result.description}
              />
            </div>
          )}
        </div>
      </main>

      {/* Footer */}
      <footer className="container mx-auto px-4 py-8 text-center text-muted-foreground">
        <p className="text-sm">
          Powered by AI • Help keep our planet clean 🌍
        </p>
      </footer>
    </div>
  );
};

export default Index;
