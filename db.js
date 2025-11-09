// MongoDB connection setup
const { MongoClient } = require('mongodb');

// Connection URI (replace with your actual MongoDB connection string)
const uri = "mongodb://localhost:27017";

// Database and collection names
const dbName = "roadSafetyApp";
const collections = {
  users: "users",
  potholes: "potholes",
  trafficLights: "trafficLights"
};

// MongoDB client
let client = null;
let db = null;

// Connect to MongoDB
async function connectToMongoDB() {
  try {
<<<<<<< HEAD
    // Create a new MongoDB client with connection timeout
    client = new MongoClient(uri, {
      serverSelectionTimeoutMS: 5000, // Timeout after 5 seconds
      connectTimeoutMS: 5000,
    });
=======
    // Create a new MongoDB client
    client = new MongoClient(uri);
>>>>>>> 3aa0480b176b0799b9103b83fd0f3e8002eaf170
    
    // Connect to the MongoDB server
    await client.connect();
    console.log("Connected to MongoDB successfully!");
    
    // Get reference to the database
    db = client.db(dbName);
    
<<<<<<< HEAD
    // Test the connection
    await db.command({ ping: 1 });
    console.log("MongoDB ping successful!");
    
    // Return the database instance
    return db;
  } catch (error) {
    console.error("Error connecting to MongoDB:", error.message || error);
    if (error.message && error.message.includes('ECONNREFUSED')) {
      throw new Error('MongoDB connection refused. Make sure MongoDB is running on localhost:27017');
    }
=======
    // Return the database instance
    return db;
  } catch (error) {
    console.error("Error connecting to MongoDB:", error);
>>>>>>> 3aa0480b176b0799b9103b83fd0f3e8002eaf170
    throw error;
  }
}

// Get database instance (connect if not already connected)
async function getDB() {
  if (!db) {
    db = await connectToMongoDB();
  }
  return db;
}

// Close MongoDB connection
async function closeConnection() {
  if (client) {
    await client.close();
    console.log("MongoDB connection closed.");
    client = null;
    db = null;
  }
}

// Export functions and constants
module.exports = {
  connectToMongoDB,
  getDB,
  closeConnection,
  collections
}; 