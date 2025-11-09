# Environment Variables Setup Guide

## Quick Setup

### Option 1: Using .env file (Recommended)

1. **Create a `.env` file** in the project root:
   ```bash
   # Create .env file
   touch .env
   ```

2. **Add your API key** to the `.env` file:
   ```
   LOVABLE_API_KEY=your-actual-api-key-here
   ```

3. **Restart your server**:
   ```bash
   npm start
   ```

### Option 2: Using Environment Variable Directly

**On macOS/Linux:**
```bash
export LOVABLE_API_KEY="your-actual-api-key-here"
npm start
```

**On Windows (Command Prompt):**
```cmd
set LOVABLE_API_KEY=your-actual-api-key-here
npm start
```

**On Windows (PowerShell):**
```powershell
$env:LOVABLE_API_KEY="your-actual-api-key-here"
npm start
```

## How to Get Your API Key

1. Go to [Lovable.dev](https://lovable.dev)
2. Sign in to your account
3. Navigate to your project settings
4. Find your API key in the settings
5. Copy the API key

## Verify Setup

After setting up, check the server console when you start it. You should see:
- No "LOVABLE_API_KEY is not configured" errors
- Server starting successfully on port 3000

## Troubleshooting

**Error: "API key not configured"**
- Make sure you've created the `.env` file in the project root
- Check that the `.env` file contains: `LOVABLE_API_KEY=your-key-here`
- Make sure there are no spaces around the `=` sign
- Restart your server after creating/editing the `.env` file

**Error: "AI gateway error"**
- Verify your API key is correct
- Check your internet connection
- Make sure the API key has the right permissions

## File Structure

Your project should have:
```
Garbage-detection-main/
├── .env              # Your API key (not in git)
├── .env.example      # Template file
├── server.js         # Server with dotenv support
└── ...
```

## Security Note

⚠️ **Never commit your `.env` file to git!** It contains sensitive information.

The `.env` file should be in your `.gitignore` file.

