#!/bin/bash

# UAV Log Viewer Setup Script
# This script automates the setup process for the UAV Log Viewer

echo "🚁 UAV Log Viewer Setup Script"
echo "================================"

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "❌ Node.js is not installed. Please install Node.js 14.x or higher from https://nodejs.org/"
    exit 1
fi

# Check Node.js version
NODE_VERSION=$(node -v | cut -d'v' -f2)
REQUIRED_VERSION="14.0.0"

if ! node -e "process.exit(process.version.split('v')[1] < '14.0.0' ? 1 : 0)" 2>/dev/null; then
    echo "❌ Node.js version $NODE_VERSION is too old. Please upgrade to version 14.x or higher."
    exit 1
fi

echo "✅ Node.js version $NODE_VERSION detected"

# Check if npm is installed
if ! command -v npm &> /dev/null; then
    echo "❌ npm is not installed. Please install npm."
    exit 1
fi

NPM_VERSION=$(npm -v)
echo "✅ npm version $NPM_VERSION detected"

# Install dependencies
echo "📦 Installing dependencies..."
npm install

if [ $? -eq 0 ]; then
    echo "✅ Dependencies installed successfully"
else
    echo "❌ Failed to install dependencies"
    exit 1
fi

# Check if Cesium Ion token is configured
if [ -z "$VUE_APP_CESIUM_TOKEN" ]; then
    echo "⚠️  Cesium Ion token not configured. 3D maps will not work."
    echo "   Get a free token from https://cesium.com/ion/"
    echo "   Then set: export VUE_APP_CESIUM_TOKEN=\"your_token_here\""
    echo "   Or create a .env file with VUE_APP_CESIUM_TOKEN=your_token_here"
else
    echo "✅ Cesium Ion token configured"
fi

# Check if OpenAI API key is configured
if [ -z "$OPENAI_API_KEY" ]; then
    if [ -f "src/config/openai.js" ] && grep -q "sk-proj-your-openai-api-key-here" src/config/openai.js; then
        echo "⚠️  OpenAI API key not configured. AI features will use fallback mode."
        echo "   Get an API key from https://platform.openai.com/api-keys"
        echo "   Then set: export OPENAI_API_KEY=\"your_key_here\""
        echo "   Or edit src/config/openai.js or use the in-app configuration dialog."
    else
        echo "✅ OpenAI API key appears to be configured in config file"
    fi
else
    echo "✅ OpenAI API key configured via environment variable"
fi

echo ""
echo "🎉 Setup completed successfully!"
echo ""
echo "To start the application:"
echo "  npm run dev"
echo ""
echo "The application will be available at:"
echo "  http://localhost:8080"
echo ""
echo "For more information, see README.md"
