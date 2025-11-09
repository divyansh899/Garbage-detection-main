#!/bin/bash

# Script to set up environment variables for the Garbage Detection project

echo "Setting up environment variables..."

# Create .env file if it doesn't exist
if [ ! -f .env ]; then
    echo "Creating .env file..."
    cat > .env << EOF
# Environment Variables Configuration
# IMPORTANT: Replace 'your-api-key-here' with your actual Lovable API key

# Lovable AI Gateway API Key
# Get your API key from: https://lovable.dev or your Lovable dashboard
LOVABLE_API_KEY=your-api-key-here
EOF
    echo "✓ Created .env file"
    echo ""
    echo "⚠️  IMPORTANT: Please edit .env file and replace 'your-api-key-here' with your actual Lovable API key"
else
    echo "✓ .env file already exists"
fi

echo ""
echo "To set your API key:"
echo "1. Edit the .env file: nano .env (or use any text editor)"
echo "2. Replace 'your-api-key-here' with your actual Lovable API key"
echo "3. Save the file"
echo "4. Restart your server: npm start"
echo ""

