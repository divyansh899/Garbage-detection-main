import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { imageData } = await req.json();
    
    if (!imageData) {
      return new Response(JSON.stringify({
        error: "No image data provided",
        category: "error",
        confidence: 0,
        description: "Please provide an image to classify"
      }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    
    if (!LOVABLE_API_KEY) {
      console.error("LOVABLE_API_KEY is not configured");
      return new Response(JSON.stringify({
        error: "API key not configured. Please set LOVABLE_API_KEY environment variable.",
        category: "error",
        confidence: 0,
        description: "Service configuration error"
      }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    console.log("Classifying garbage image...", { imageDataLength: imageData?.length || 0 });

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          {
            role: "system",
            content: "You are an expert garbage classification AI. Analyze images and classify garbage into exactly one of these categories: plastic, paper, metal, organic, or other. Return ONLY a JSON object with 'category' (one of: plastic, paper, metal, organic, other), 'confidence' (a number between 0-100), and 'description' (a brief description of the item)."
          },
          {
            role: "user",
            content: [
              { type: "text", text: "Classify this garbage item into plastic, paper, metal, organic, or other. Be precise. Return a JSON object with category, confidence (0-100), and description." },
              { type: "image_url", image_url: { url: imageData } }
            ]
          }
        ],
        response_format: { type: "json_object" }
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("AI gateway error:", response.status, errorText);
      return new Response(JSON.stringify({
        error: `AI gateway error: ${response.status} - ${errorText}`,
        category: "error",
        confidence: 0,
        description: "Failed to connect to AI service"
      }), {
        status: response.status,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const data = await response.json();
    console.log("AI response:", data);
    
    if (!data.choices || !data.choices[0] || !data.choices[0].message) {
      throw new Error("Invalid response format from AI service");
    }

    const aiResponse = data.choices[0].message.content;
    console.log("AI content:", aiResponse);
    
    let result;
    try {
      result = JSON.parse(aiResponse);
    } catch (parseError) {
      console.error("Failed to parse AI response:", parseError);
      // Try to extract JSON from the response if it's wrapped in text
      const jsonMatch = aiResponse.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        result = JSON.parse(jsonMatch[0]);
      } else {
        throw new Error("Could not parse AI response as JSON");
      }
    }

    // Validate result structure
    if (!result.category || typeof result.confidence !== 'number') {
      console.error("Invalid result structure:", result);
      return new Response(JSON.stringify({
        error: "Invalid response format from AI",
        category: "error",
        confidence: 0,
        description: "AI returned invalid data format"
      }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Ensure confidence is a number between 0-100
    result.confidence = Math.max(0, Math.min(100, Number(result.confidence)));

    return new Response(JSON.stringify(result), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 200
    });
  } catch (error) {
    console.error('Error in classify-garbage function:', error);
    return new Response(JSON.stringify({
      error: error instanceof Error ? error.message : "Unknown error",
      category: "error",
      confidence: 0,
      description: "Failed to classify image"
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
