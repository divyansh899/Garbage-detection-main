// Import required modules
require('dotenv').config(); // Load environment variables from .env file
const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const { connectToMongoDB, getDB, collections } = require('./db');
const { ObjectId } = require('mongodb');

// Create Express app
const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
// Configure CORS
app.use(cors({
  origin: '*', // Allow all origins (you can restrict this to your frontend URL in production)
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  credentials: true
}));

// Handle preflight requests
app.options('*', cors());

// Increase body size limit to handle large base64 images (50MB)
app.use(bodyParser.json({ limit: '50mb' }));
app.use(bodyParser.urlencoded({ extended: true, limit: '50mb' }));
app.use(express.static(__dirname)); // Serve static files from root directory

// Serve built AI React app (if present) under /ai
const aiBuildDir = path.join(__dirname, 'ai-dist');
if (fs.existsSync(aiBuildDir)) {
  app.use('/ai', express.static(aiBuildDir));
  app.get('/ai/*', (req, res) => {
    res.sendFile(path.join(aiBuildDir, 'index.html'));
  });
}

// MongoDB connection
let db;
let isConnecting = false;
async function initializeDB() {
  if (isConnecting) {
    return; // Prevent multiple simultaneous connection attempts
  }
  
  try {
    isConnecting = true;
    db = await connectToMongoDB();
    console.log('Database connection established');
    isConnecting = false;
    
    // Ensure collections exist
    const collections = ['users', 'potholes', 'trafficLights'];
    for (const collection of collections) {
      const exists = await db.listCollections({ name: collection }).hasNext();
      if (!exists) {
        await db.createCollection(collection);
        console.log(`Created collection: ${collection}`);
      }
    }
  } catch (err) {
    isConnecting = false;
    console.error('Failed to connect to MongoDB:', err.message || err);
    console.error('Make sure MongoDB is running. Start it with: mongod --dbpath data/db');
    // Retry connection after 5 seconds
    setTimeout(initializeDB, 5000);
  }
}

// Initialize database connection
initializeDB();

// Middleware to ensure database connection
app.use(async (req, res, next) => {
  if (!db) {
    try {
      db = await getDB();
    } catch (error) {
      console.error('Database connection error:', error.message || error);
      return res.status(500).json({ 
        message: 'Database connection error',
        error: error.message || 'MongoDB is not running. Please start MongoDB with: mongod --dbpath data/db',
        details: 'Make sure MongoDB is installed and running on localhost:27017'
      });
    }
  }
  next();
});

// Routes

// Health check endpoint to verify MongoDB connection
app.get('/api/health', async (req, res) => {
  try {
    if (!db) {
      return res.status(500).json({ status: 'error', message: 'Database not connected' });
    }
    
    // Ping the database
    await db.command({ ping: 1 });
    res.json({ status: 'ok', message: 'MongoDB connected' });
  } catch (error) {
    console.error('Health check failed:', error);
    res.status(500).json({ status: 'error', message: error.message });
  }
});

// Serve the login page
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

// Serve the home page
app.get('/home', (req, res) => {
  res.sendFile(path.join(__dirname, 'home.html'));
});

// Serve the registration page
app.get('/register', (req, res) => {
  res.sendFile(path.join(__dirname, 'register.html'));
});

// API: Login endpoint
app.post('/api/login', async (req, res) => {
  try {
    const { username, password } = req.body;
    
    // Basic validation
    if (!username || !password) {
      return res.status(400).json({ message: 'Username and password are required' });
    }
    
    // Check if user exists in database
    const user = await db.collection(collections.users).findOne({ username });
    
    // In a real app, you would compare hashed passwords
    // This is a simplified example for demonstration
    if (user && user.password === password) {
      return res.status(200).json({ success: true, message: 'Login successful' });
    } else {
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ message: 'Server error during login' });
  }
});

// API: Registration endpoint
app.post('/api/register', async (req, res) => {
  try {
    console.log('Registration request received:', req.body);
    const { fullname, email, username, password } = req.body;
    
    // Basic validation
    if (!fullname || !email || !username || !password) {
      return res.status(400).json({ 
        success: false, 
        message: 'All fields are required' 
      });
    }
    
    // Check if username already exists
    const existingUsername = await db.collection(collections.users).findOne({ username });
    if (existingUsername) {
      return res.status(400).json({ 
        success: false, 
        message: 'Username already exists',
        error: 'username_exists'
      });
    }
    
    // Check if email already exists
    const existingEmail = await db.collection(collections.users).findOne({ email });
    if (existingEmail) {
      return res.status(400).json({ 
        success: false, 
        message: 'Email already registered',
        error: 'email_exists'
      });
    }
    
    // Create new user document
    const newUser = {
      fullname,
      email,
      username,
      password, // In a real app, this would be hashed
      createdAt: new Date()
    };
    
    // Insert new user into database
    const result = await db.collection(collections.users).insertOne(newUser);
    console.log('User registered successfully:', username);
    
    res.status(201).json({ 
      success: true, 
      message: 'Registration successful',
      userId: result.insertedId
    });
    
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Server error during registration',
      error: error.message
    });
  }
});

// API: Get all potholes
app.get('/api/potholes', async (req, res) => {
  try {
    const potholes = await db.collection(collections.potholes).find({}).toArray();
    res.status(200).json(potholes);
  } catch (error) {
    console.error('Error fetching potholes:', error);
    res.status(500).json({ message: 'Server error while fetching potholes' });
  }
});

// API: Report a new pothole
app.post('/api/potholes', async (req, res) => {
  try {
    const { latitude, longitude, severity, description } = req.body;
    
    // Basic validation
    if (!latitude || !longitude) {
      return res.status(400).json({ message: 'Latitude and longitude are required' });
    }
    
    // Create pothole document
    const newPothole = {
      latitude,
      longitude,
      severity: severity || 'medium',
      description: description || '',
      reportedAt: new Date(),
      status: 'reported'
    };
    
    // Insert into database
    const result = await db.collection(collections.potholes).insertOne(newPothole);
    
    res.status(201).json({ 
      success: true, 
      message: 'Pothole reported successfully',
      id: result.insertedId
    });
  } catch (error) {
    console.error('Error reporting pothole:', error);
    res.status(500).json({ message: 'Server error while reporting pothole' });
  }
});

app.post('/api/classify-garbage', async (req, res) => {
  console.log('=== CLASSIFICATION REQUEST RECEIVED ===');
  try {
    const { imageData } = req.body;
    
    if (!imageData) {
      console.error('No image data provided');
      return res.status(400).json({
        error: "No image data provided",
        category: "error",
        confidence: 0,
        description: "Please provide an image to classify"
      });
    }

    // Validate image data format
    if (typeof imageData !== 'string') {
      return res.status(400).json({
        error: "Invalid image data format",
        category: "error",
        confidence: 0,
        description: "Image data must be a base64 encoded string"
      });
    }

    if (!imageData.startsWith('data:image') && !imageData.match(/^[A-Za-z0-9+/=]+$/)) {
      return res.status(400).json({
        error: "Invalid image data format",
        category: "error",
        confidence: 0,
        description: "Image data must be a valid base64 encoded image"
      });
    }

    console.log("=== CLASSIFICATION REQUEST START ===");
    console.log("Classifying garbage image using OpenCV server...", { 
      imageDataLength: imageData?.length || 0,
      imageDataPrefix: imageData?.substring(0, 50) || 'N/A',
      hasDataUrlPrefix: imageData?.startsWith('data:image') || false
    });

    // Forward request to Python OpenCV classification server
    const pythonServerUrl = process.env.PYTHON_SERVER_URL || 'http://localhost:5001';
    console.log(`[STEP 1] Forwarding request to Python server: ${pythonServerUrl}/classify`);
    
    // Create AbortController for timeout
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 30000); // 30 second timeout
    
    let response;
    try {
      console.log(`[STEP 2] Attempting to connect to Python server at ${pythonServerUrl}/classify`);
      response = await fetch(`${pythonServerUrl}/classify`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Accept": "application/json",
        },
        body: JSON.stringify({ 
          image: imageData.split(',')[1] || imageData // Remove data URL prefix if present
        }),
        signal: controller.signal
      });
      
      clearTimeout(timeoutId);
      console.log(`[STEP 3] Received response from Python server. Status: ${response.status}`);
    } catch (fetchError) {
      clearTimeout(timeoutId);
      
      console.error(`[ERROR] Fetch error occurred:`, {
        name: fetchError.name,
        message: fetchError.message,
        code: fetchError.code,
        stack: fetchError.stack
      });
      
      // Handle timeout or connection errors
      if (fetchError.name === 'AbortError') {
        console.error("[ERROR] Request timeout - Python server did not respond in time");
        return res.status(504).json({
          error: "Request timeout",
          category: "error",
          confidence: 0,
          description: "Classification request timed out. The Python server may be slow or unresponsive. Please try again or start the Python server with: python classify_server.py"
        });
      }
      
      // Connection refused or fetch failed - Python server is not running
      console.error("[ERROR] Connection error - Python server is not running:", fetchError.message);
      console.error("[ERROR] Error details:", {
        name: fetchError.name,
        message: fetchError.message,
        code: fetchError.code
      });
      return res.status(503).json({
        error: "Classification service not available",
        category: "error",
        confidence: 0,
        description: "Python OpenCV server is not running. Please start it with: python classify_server.py or npm run classify:server"
      });
    }

    if (!response.ok) {
      console.error(`[ERROR] Python server returned error status: ${response.status}`);
      let errorData;
      try {
        const errorText = await response.text();
        console.error(`[ERROR] Python server error (${response.status}):`, errorText);
        console.error("[ERROR] Response headers:", Object.fromEntries(response.headers.entries()));
        
        // Try to parse as JSON
        try {
          errorData = JSON.parse(errorText);
        } catch (e) {
          errorData = { 
            error: `Server error (${response.status})`,
            details: errorText
          };
        }
      } catch (e) {
        errorData = { 
          error: `HTTP ${response.status}: ${response.statusText}`,
          description: `Server returned error ${response.status}`
        };
      }
      
      // Handle 403 Forbidden - likely CORS or permission issue
      if (response.status === 403) {
        console.error("[ERROR] 403 Forbidden - CORS or permission issue");
        return res.status(503).json({
          error: "Python server returned 403 Forbidden",
          category: "error",
          confidence: 0,
          description: "Python server rejected the request (403 Forbidden). This may be a CORS issue. Please restart the Python server with: python classify_server.py"
        });
      }
      
      // If Python server is not running, provide helpful error
      if (response.status === 0 || response.status >= 500 || response.status === 503) {
        return res.status(503).json({
          error: errorData.error || "Classification service unavailable",
          category: "error",
          confidence: 0,
          description: errorData.description || "Please make sure the Python server is running. Start it with: python classify_server.py"
        });
      }
      
      // Return the error from Python server with proper structure
      return res.status(response.status).json({
        error: errorData.error || "Classification error",
        category: errorData.category || "error",
        confidence: errorData.confidence || 0,
        description: errorData.description || "Failed to classify image"
      });
    }

    let result;
    try {
      console.log(`[STEP 4] Parsing JSON response from Python server`);
      result = await response.json();
      console.log("[STEP 5] Classification result from Python server:", JSON.stringify(result, null, 2));
    } catch (parseError) {
      console.error("[ERROR] Failed to parse JSON response:", parseError);
      return res.status(500).json({
        error: "Invalid response from classification service",
        category: "error",
        confidence: 0,
        description: "Failed to parse response from Python server"
      });
    }

    // Handle error response from Python server
    // Only treat as error if category is explicitly 'error'
    if (result && result.category === 'error') {
      console.error("[ERROR] Python server returned error in result:", result.error || 'Unknown error');
      console.error("[ERROR] Full error result:", JSON.stringify(result, null, 2));
      // Return error response but with proper structure
      return res.status(400).json({
        error: result.error || 'Classification error',
        category: 'error',
        confidence: result.confidence || 0,
        description: result.description || result.error || 'Failed to classify image'
      });
    }

    // Validate and fix result structure
    if (!result || typeof result !== 'object') {
      console.error("Invalid result type:", typeof result);
      result = {
        category: 'other',
        confidence: 40.0,
        description: 'Invalid response format. Classified as "other".'
      };
    }

    // Ensure category exists
    if (!result.category || typeof result.category !== 'string') {
      console.warn("Missing or invalid category, defaulting to 'other'");
      result.category = 'other';
    }

    // Ensure confidence is a number between 0-100
    if (typeof result.confidence !== 'number' || isNaN(result.confidence)) {
      console.warn("Missing or invalid confidence, defaulting to 40.0");
      result.confidence = 40.0;
    }
    result.confidence = Math.max(0, Math.min(100, Number(result.confidence)));

    // Ensure description exists
    if (!result.description || typeof result.description !== 'string') {
      result.description = `Classified as ${result.category}`;
    }

    console.log("[STEP 6] Final classification result:", JSON.stringify(result, null, 2));
    console.log("=== CLASSIFICATION REQUEST END (SUCCESS) ===");
    res.json(result);
  } catch (error) {
    console.error("=== CLASSIFICATION REQUEST END (ERROR) ===");
    console.error('[ERROR] Error in classify-garbage endpoint:', error);
    console.error('[ERROR] Error name:', error.name);
    console.error('[ERROR] Error message:', error.message);
    console.error('[ERROR] Error code:', error.code);
    console.error('[ERROR] Error stack:', error.stack);
    
    // Check if it's a connection error
    if (error.code === 'ECONNREFUSED' || 
        error.message.includes('fetch failed') || 
        error.message.includes('ECONNREFUSED') || 
        error.name === 'TypeError' ||
        error.message.includes('ECONNREFUSED')) {
      console.error("Python server connection refused - server is not running");
      return res.status(503).json({
        error: "Classification service not available",
        category: "error",
        confidence: 0,
        description: "Python OpenCV server is not running. Please start it with: python classify_server.py or npm run classify:server"
      });
    }
    
    // Check if it's a timeout error
    if (error.name === 'AbortError') {
      console.error("Request timeout - Python server did not respond");
      return res.status(504).json({
        error: "Request timeout",
        category: "error",
        confidence: 0,
        description: "Classification request timed out. The Python server may be slow or unresponsive. Please try again or start the Python server with: python classify_server.py"
      });
    }
    
    const errorMessage = error instanceof Error ? error.message : String(error);
    console.error("Unexpected error:", errorMessage);
    res.status(500).json({
      error: errorMessage,
      category: "error",
      confidence: 0,
      description: `Failed to classify image: ${errorMessage}. Please check the server logs for more details. Make sure the Python server is running: python classify_server.py`
    });
  }
});



// Start the server
app.listen(PORT, () => {
  console.log(` http://localhost:${PORT}`);
}); 