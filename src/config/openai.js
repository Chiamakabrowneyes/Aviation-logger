/**
 * OpenAI Configuration
 * Handles OpenAI API configuration and key management
 */

export default {
    apiKey: 'sk-proj-your-openai-api-key-here',
    baseURL: 'https://api.openai.com/v1',
    model: 'gpt-3.5-turbo',
    maxTokens: 1000,
    temperature: 0.7,

    // Flight data specific prompts
    systemPrompt: `You are an expert UAV (Unmanned Aerial Vehicle) flight data analyst AI assistant. 
Your role is to analyze flight log data and provide intelligent insights, explanations, and recommendations.

Key capabilities:
- Analyze altitude, speed, battery, attitude, and flight path data
- Identify patterns, anomalies, and performance metrics
- Provide safety recommendations and flight insights
- Explain technical concepts in accessible language
- Generate summaries and visualizations

Guidelines:
- Always prioritize safety in your analysis
- Provide specific data points when available
- Use clear, professional language
- Offer actionable recommendations
- Be concise but comprehensive
- If data is missing, explain what's needed

You have access to parsed flight data including GPS coordinates, attitude data, battery status, ` +
    'events, and flight modes.',

    // Context templates for different query types
    contextTemplates: {
        altitude: 'Analyze altitude data including maximum altitude, climb rates, and altitude patterns.',
        speed: 'Analyze speed data including maximum speed, average speed, and speed variations.',
        battery: 'Analyze battery performance including voltage drops, current consumption, and battery health.',
        attitude: 'Analyze aircraft attitude including roll, pitch, yaw stability and control effectiveness.',
        events: 'Analyze flight events, warnings, errors, and critical incidents.',
        flightPath: 'Analyze flight trajectory, waypoints, navigation accuracy, and path efficiency.',
        performance: 'Provide overall flight performance analysis and recommendations.',
        safety: 'Focus on safety aspects, potential risks, and recommendations for improvement.'
    }
}
