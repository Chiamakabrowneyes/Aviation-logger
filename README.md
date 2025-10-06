# UAV Log Viewer with AI Assistant

![log seeking](preview.gif "Logo Title Text 1")
A comprehensive web-based flight log analysis tool that supports multiple UAV log formats (MAVLink, Dataflash, DJI) with an integrated AI-powered chat assistant for intelligent flight data analysis and anomaly detection.
## 🚀 Features

- **Multi-Format Support**: Parse and analyze logs from MAVLink (.tlog), Dataflash (.bin), and DJI (.txt) formats
- **Interactive 3D Visualization**: View flight paths in 3D using Cesium.js
- **Advanced Plotting**: Create custom plots and graphs using Plotly.js
- **AI-Powered Analysis**: Chat with an AI assistant for intelligent flight data insights
- **Anomaly Detection**: Automated detection and analysis of flight anomalies
- **Real-time Processing**: Fast parsing and visualization of large log files
- **Modern UI**: Clean, responsive interface built with Vue.js

## 📋 Prerequisites

Before you begin, ensure you have the following installed:

- **Node.js**: Version 14.x or higher (recommended: 16.x+)
- **npm**: Version 6.x or higher (comes with Node.js)
- **Git**: For cloning the repository

### System Requirements

- **RAM**: Minimum 4GB, recommended 8GB+
- **Storage**: At least 2GB free space
- **Browser**: Modern browser with WebGL support (Chrome, Firefox, Safari, Edge)

## 🛠️ Installation

### 1. Clone the Repository

```bash
# Clone the repository (currently on clean-main branch)
git clone -b clean-main https://github.com/Chiamakabrowneyes/Aviation-logger.git
cd Aviation-logger
```

**Alternative**: If you prefer SSH:
```bash
git clone -b clean-main git@github.com:Chiamakabrowneyes/Aviation-logger.git
cd Aviation-logger
```

**Note**: The repository uses the `clean-main` branch as the primary branch to ensure no sensitive data is included in the git history.

### 2. Install Dependencies

```bash
# Install Node.js dependencies
npm install

# This will also run postinstall scripts to apply necessary patches
```

### 3. Configure API Keys

#### Cesium Ion Token (Required for 3D Maps)

For 3D map visualization, you need a free Cesium Ion token:

1. Sign up for a free account at [Cesium Ion](https://cesium.com/ion/)
2. Create a new access token in your dashboard
3. Set the environment variable:

```bash
# Linux/Mac
export VUE_APP_CESIUM_TOKEN="your_cesium_ion_token_here"

# Windows (Command Prompt)
set VUE_APP_CESIUM_TOKEN=your_cesium_ion_token_here

# Windows (PowerShell)
$env:VUE_APP_CESIUM_TOKEN="your_cesium_ion_token_here"
```

Or create a `.env` file in the project root:
```
VUE_APP_CESIUM_TOKEN=your_cesium_ion_token_here
OPENAI_API_KEY=your_openai_api_key_here
```

**Quick Setup**: Copy the example environment file:
```bash
cp env.example .env
# Then edit .env with your actual tokens
```

#### OpenAI API Key 

For AI assistant functionality:

1. Get an OpenAI API key from [OpenAI Platform](https://platform.openai.com/api-keys)
2. Set the environment variable:

```bash
# Linux/Mac
export OPENAI_API_KEY="your_openai_api_key_here"

# Windows (Command Prompt)
set OPENAI_API_KEY=your_openai_api_key_here

# Windows (PowerShell)
$env:OPENAI_API_KEY="your_openai_api_key_here"
```

Or add to your `.env` file:
```
OPENAI_API_KEY=your_openai_api_key_here
```

**Configuration Methods:**
   - **Method 1**: Set environment variable `OPENAI_API_KEY` (recommended for security)
   - **Method 2**: Edit `src/config/openai.js` and replace the placeholder with your API key
   - **Method 3**: Use the in-app configuration dialog

## 🔒 Security Notes

**Important**: Never commit API keys to version control!

- ✅ **Use environment variables** (`OPENAI_API_KEY`, `VUE_APP_CESIUM_TOKEN`)
- ✅ **Use `.env` files** (add `.env` to `.gitignore`)
- ✅ **Use the in-app configuration dialog**
- ❌ **Don't hardcode keys** in source files
- ❌ **Don't commit `.env` files** to the repository

The codebase uses placeholder values (`sk-proj-your-openai-api-key-here`) that must be replaced with your actual keys.

## 🚀 Running the Application

### Development Mode

```bash
# Start the development server
npm run dev

# Alternative command
npm start
```

The application will be available at:
- **Local**: http://localhost:8080
- **Network**: http://0.0.0.0:8080 (accessible from other devices on your network)

### Production Build

```bash
# Build for production
npm run build

# The built files will be in the 'dist' directory
```

## 📁 Project Structure

```
UAVLogViewer-master/
├── src/
│   ├── components/          # Vue.js components
│   │   ├── ChatAssistant.vue    # AI chat interface
│   │   ├── SideBarFileManager.vue # File upload and processing
│   │   ├── CesiumViewer.vue      # 3D map visualization
│   │   ├── Plotly.vue           # Chart plotting
│   │   └── ...
│   ├── utils/               # Utility classes
│   │   ├── AIResponseGenerator.js
│   │   ├── LLMAnomalyDetector.js
│   │   └── ...
│   ├── services/            # API services
│   │   └── OpenAIService.js
│   ├── tools/              # Parsers and data extractors
│   │   ├── parsers/        # Log file parsers
│   │   └── dataExtractors/ # Data extraction utilities
│   └── config/             # Configuration files
├── build/                  # Webpack configuration
├── static/                 # Static assets
└── package.json           # Dependencies and scripts
```

## 🎯 Usage Guide

### 1. Upload Flight Logs

- **Drag & Drop**: Simply drag your log file onto the upload area
- **Browse**: Click "Browse Files" to select a file
- **Sample Data**: Click "Load Sample" to test with included sample data

### 2. View Flight Data

- **3D Map**: Automatically displays flight path in 3D
- **Plots**: View altitude, speed, attitude, and other telemetry data
- **Events**: Review flight events and mode changes

### 3. AI Assistant

- **Chat Interface**: Click the chat button in the bottom-right corner
- **Ask Questions**: Ask about flight performance, anomalies, or specific metrics
- **Anomaly Detection**: Ask "Show me anomalies" for automated safety analysis

### Supported File Formats

| Format | Extension | Description |
|--------|-----------|-------------|
| MAVLink | .tlog | ArduPilot MAVLink telemetry logs |
| Dataflash | .bin | ArduPilot Dataflash binary logs |
| DJI | .txt | DJI drone flight logs |

## 🔧 Configuration

### OpenAI API Setup

1. **Get API Key**: Visit [OpenAI Platform](https://platform.openai.com/api-keys)
2. **Configure**: Use the in-app dialog or edit `src/config/openai.js`
3. **Test**: The app will test the connection automatically

### Custom Configuration

- **Map Tiles**: Modify Cesium configuration in `CesiumViewer.vue`
- **Plot Defaults**: Edit default plots in `Home.vue`
- **AI Prompts**: Customize AI behavior in `OpenAIService.js`


```

## 🐛 Troubleshooting

### Common Issues

1. **Memory Issues During Build**
   ```bash
   # Increase Node.js memory limit
   export NODE_OPTIONS="--max_old_space_size=4096"
   npm run build
   ```

2. **ESLint Errors**
   ```bash
   # Fix automatically
   npm run lint:fix
   ```

3. **Port Already in Use**
   ```bash
   # Kill process on port 8080
   lsof -ti:8080 | xargs kill -9
   ```

4. **3D Maps Not Loading**
   - Verify Cesium Ion token is set correctly
   - Check that `VUE_APP_CESIUM_TOKEN` environment variable is exported
   - Ensure token is valid at [Cesium Ion Dashboard](https://cesium.com/ion/)
   - Check browser console for Cesium-related errors

5. **AI Assistant Not Working**
   - Check OpenAI API key configuration
   - Ensure you've replaced the placeholder `sk-proj-your-openai-api-key-here` with your actual key
   - Verify internet connection
   - Check browser console for errors

### Performance Optimization

- **Large Files**: For files >100MB, consider processing in chunks
- **Memory Usage**: Close other applications if experiencing slowdowns
- **Browser Cache**: Clear browser cache if experiencing display issues


**Happy Flying! 🚁✈️**