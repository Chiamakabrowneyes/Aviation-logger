/**
 * OpenAI Service
 * Handles communication with OpenAI API for flight data analysis
 */

import openaiConfig from '../config/openai.js'

export default class OpenAIService {
    constructor () {
        console.log('🏗️ OpenAIService Constructor:')
        console.log('  - Config loaded:', openaiConfig)
        console.log('  - API Key from config:', openaiConfig.apiKey)

        // Check for environment variable first, then config, then placeholder
        this.apiKey = process.env.OPENAI_API_KEY ||
                     openaiConfig.apiKey ||
                     'sk-proj-your-openai-api-key-here'
        this.baseURL = 'https://api.openai.com/v1'
        this.model = 'gpt-3.5-turbo'
        this.maxTokens = 1000
        this.temperature = 0.7
        this.systemPrompt = 'You are an expert flight data analyst AI assistant. ' +
            'Your role is to analyze raw flight log data and provide intelligent insights, ' +
            'recommendations, and answers to user questions.\n\n' +
            'Key capabilities:\n' +
            '- Analyze GPS, attitude, battery, and other flight telemetry data\n' +
            '- Calculate flight statistics (altitude, speed, distance, duration)\n' +
            '- Identify flight patterns, anomalies, and performance metrics\n' +
            '- Provide safety recommendations and operational insights\n' +
            '- Answer specific questions about flight characteristics\n\n' +
            'When analyzing flight data:\n' +
            '1. Examine the raw message data to understand the flight profile\n' +
            '2. Calculate relevant metrics from the actual data points\n' +
            '3. Identify patterns, trends, and anomalies\n' +
            '4. Provide specific, data-driven insights\n' +
            '5. Offer actionable recommendations when appropriate\n\n' +
            'Always base your analysis on the actual flight data provided, ' +
            'not assumptions. Be precise with calculations and cite specific ' +
            'data points when making claims.'

        console.log('  - Final API Key:', this.apiKey)
        console.log('  - Base URL:', this.baseURL)
        console.log('  - Model:', this.model)
    }

    /**
     * Generate AI response using OpenAI API
     */
    async generateResponse (userQuery, flightData, analysisResults) {
        console.log('🤖 OpenAI generateResponse called:')
        console.log('  - User query:', userQuery)
        console.log('  - Flight data available:', !!flightData)
        console.log('  - Analysis results:', analysisResults)
        console.log('  - API Key configured:', this.isConfigured())
        console.log('  - Base URL:', this.baseURL)
        console.log('  - Model:', this.model)

        try {
            const messages = this.buildMessages(userQuery, flightData, analysisResults)
            console.log('  - Messages built, making API call...')

            console.log('  - Making API call to:', `${this.baseURL}/chat/completions`)
            console.log('  - Authorization header:', `Bearer ${this.apiKey.substring(0, 20)}...`)
            const requestBody = {
                model: this.model,
                messages: messages,
                max_tokens: this.maxTokens, // eslint-disable-line camelcase
                temperature: this.temperature
            }

            console.log('  - Request body:', JSON.stringify(requestBody))

            const response = await fetch(`${this.baseURL}/chat/completions`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${this.apiKey}`
                },
                body: JSON.stringify(requestBody)
            })

            console.log('  - API response status:', response.status)

            if (!response.ok) {
                const errorData = await response.json()
                console.error('  - API error data:', errorData)
                throw new Error(`OpenAI API error: ${response.status} - ${errorData.error?.message || 'Unknown error'}`)
            }

            const data = await response.json()
            const aiResponse = data.choices[0]?.message?.content || 'No response generated'

            console.log('✅ OpenAI response received:', aiResponse.substring(0, 100) + '...')

            return {
                text: aiResponse,
                usage: data.usage,
                model: data.model
            }
        } catch (error) {
            console.error('❌ OpenAI API Error:', error)
            throw error
        }
    }

    /**
     * Build messages array for OpenAI API
     */
    buildMessages (userQuery, flightData, analysisResults) {
        const messages = [
            {
                role: 'system',
                content: this.systemPrompt
            },
            {
                role: 'user',
                content: this.buildUserMessage(userQuery, flightData, analysisResults)
            }
        ]

        return messages
    }

    /**
     * Build the user message with context
     */
    buildUserMessage (userQuery, flightData, analysisResults) {
        let message = `User Query: "${userQuery}"\n\n`

        // Add flight data context
        if (flightData) {
            message += 'Flight Data Context:\n'
            message += `- Log Type: ${flightData.logType || 'Unknown'}\n`
            message += `- File: ${flightData.file || 'Unknown'}\n`
            message += `- Available Message Types: ${Object.keys(flightData.messages || {}).join(', ')}\n`

            if (flightData.metadata) {
                message += `- Flight Start Time: ${flightData.metadata.startTime || 'Unknown'}\n`
            }

            if (flightData.currentTrajectory && flightData.currentTrajectory.length > 0) {
                message += `- Flight Path Points: ${flightData.currentTrajectory.length}\n`
            }

            // Add raw flight data for LLM analysis
            message += '\nRaw Flight Data:\n'
            const formattedFlightData = this.formatFlightDataForLLM(flightData)
            console.log('📊 Formatted flight data for LLM:', formattedFlightData.substring(0, 500) + '...')
            message += formattedFlightData
        }

        message += '\nPlease analyze this flight data and provide a comprehensive response to the user\'s query. ' +
            'Focus on insights, patterns, and actionable recommendations based on the actual data.'

        return message
    }

    /**
     * Format flight data for LLM consumption
     */
    formatFlightDataForLLM (flightData) {
        let formattedData = ''

        if (flightData.messages) {
            // Get all available message types
            const allMessageTypes = Object.keys(flightData.messages)
            formattedData += `\nAvailable Message Types: ${allMessageTypes.join(', ')}\n`

            // Look for GPS-related messages (could be GPS, GPS[0], GLOBAL_POSITION_INT, etc.)
            const gpsMessageTypes = allMessageTypes.filter(type =>
                type.includes('GPS') || type.includes('POSITION') || type.includes('LOCATION')
            )

            // Look for attitude messages
            const attitudeMessageTypes = allMessageTypes.filter(type =>
                type.includes('ATT') || type.includes('ATTITUDE')
            )

            // Look for battery messages
            const batteryMessageTypes = allMessageTypes.filter(type =>
                type.includes('BAT') || type.includes('BATTERY') || type.includes('POWER')
            )

            // Sample GPS messages for altitude analysis
            if (gpsMessageTypes.length > 0) {
                formattedData += `\nGPS/Position Messages Found: ${gpsMessageTypes.join(', ')}\n`
                for (const gpsType of gpsMessageTypes.slice(0, 2)) { // Show max 2 GPS types
                    const messages = flightData.messages[gpsType]
                    if (messages && messages.length > 0) {
                        const sampleSize = Math.min(3, messages.length)
                        const sampleMessages = messages.slice(0, sampleSize)

                        formattedData += `\n${gpsType} Messages (${messages.length} total, ` +
                            `showing first ${sampleSize}):\n`

                        // Debug: Show the actual structure of the first message
                        if (sampleMessages.length > 0) {
                            console.log(`🔍 Debug: ${gpsType} message structure:`, Object.keys(sampleMessages[0]))
                            formattedData += '  Debug - Available fields: ' +
                                `${Object.keys(sampleMessages[0]).join(', ')}\n`
                        }
                        sampleMessages.forEach((msg, index) => {
                            // Extract key fields for GPS messages - check all possible field names
                            const keyFields = {}

                            // Altitude fields (different formats)
                            if (msg.altitude !== undefined) keyFields.altitude = msg.altitude
                            if (msg.Alt !== undefined) keyFields.Alt = msg.Alt
                            if (msg.alt !== undefined) keyFields.alt = msg.alt

                            // Latitude fields
                            if (msg.latitude !== undefined) keyFields.latitude = msg.latitude
                            if (msg.Lat !== undefined) keyFields.Lat = msg.Lat
                            if (msg.lat !== undefined) keyFields.lat = msg.lat

                            // Longitude fields
                            if (msg.longitude !== undefined) keyFields.longitude = msg.longitude
                            if (msg.Lng !== undefined) keyFields.Lng = msg.Lng
                            if (msg.lon !== undefined) keyFields.lon = msg.lon

                            // Speed fields
                            if (msg.groundspeed !== undefined) keyFields.groundspeed = msg.groundspeed
                            if (msg.speed !== undefined) keyFields.speed = msg.speed
                            if (msg.Spd !== undefined) keyFields.Spd = msg.Spd

                            // Additional GPS fields
                            if (msg.Status !== undefined) keyFields.Status = msg.Status
                            if (msg.status !== undefined) keyFields.status = msg.status
                            if (msg.time_boot_ms !== undefined) {
                                keyFields.time_boot_ms = msg.time_boot_ms // eslint-disable-line camelcase
                            }

                            formattedData += `  ${index + 1}. ${JSON.stringify(keyFields)}\n`
                        })
                    }
                }
            }

            // Sample attitude messages
            if (attitudeMessageTypes.length > 0) {
                formattedData += `\nAttitude Messages Found: ${attitudeMessageTypes.join(', ')}\n`
                for (const attType of attitudeMessageTypes.slice(0, 1)) {
                    const messages = flightData.messages[attType]
                    if (messages && messages.length > 0) {
                        const sampleSize = Math.min(3, messages.length)
                        const sampleMessages = messages.slice(0, sampleSize)

                        formattedData += `\n${attType} Messages (${messages.length} total, ` +
                            `showing first ${sampleSize}):\n`
                        sampleMessages.forEach((msg, index) => {
                            const keyFields = {}
                            if (msg.roll !== undefined) keyFields.roll = msg.roll
                            if (msg.pitch !== undefined) keyFields.pitch = msg.pitch
                            if (msg.yaw !== undefined) keyFields.yaw = msg.yaw
                            if (msg.heading !== undefined) keyFields.heading = msg.heading

                            formattedData += `  ${index + 1}. ${JSON.stringify(keyFields)}\n`
                        })
                    }
                }
            }

            // Sample battery messages
            if (batteryMessageTypes.length > 0) {
                formattedData += `\nBattery Messages Found: ${batteryMessageTypes.join(', ')}\n`
                for (const batType of batteryMessageTypes.slice(0, 1)) {
                    const messages = flightData.messages[batType]
                    if (messages && messages.length > 0) {
                        const sampleSize = Math.min(3, messages.length)
                        const sampleMessages = messages.slice(0, sampleSize)

                        formattedData += `\n${batType} Messages (${messages.length} total, ` +
                            `showing first ${sampleSize}):\n`
                        sampleMessages.forEach((msg, index) => {
                            const keyFields = {}
                            if (msg.voltage !== undefined) keyFields.voltage = msg.voltage
                            if (msg.current !== undefined) keyFields.current = msg.current
                            if (msg.capacity !== undefined) keyFields.capacity = msg.capacity
                            if (msg.remaining !== undefined) keyFields.remaining = msg.remaining

                            formattedData += `  ${index + 1}. ${JSON.stringify(keyFields)}\n`
                        })
                    }
                }
            }

            // Add trajectory data if available
            if (flightData.currentTrajectory && flightData.currentTrajectory.length > 0) {
                const sampleSize = Math.min(10, flightData.currentTrajectory.length)
                const sampleTrajectory = flightData.currentTrajectory.slice(0, sampleSize)

                formattedData += `\nFlight Trajectory (${flightData.currentTrajectory.length} points, ` +
                    `showing first ${sampleSize}):\n`
                sampleTrajectory.forEach((point, index) => {
                    // Handle different trajectory formats (array vs object)
                    if (Array.isArray(point)) {
                        // Array format: [longitude, latitude, altitude, timestamp]
                        formattedData += `  ${index + 1}. Lon: ${point[0]}, Lat: ${point[1]}, ` +
                            `Alt: ${point[2]}, Time: ${point[3]}\n`
                    } else {
                        // Object format: {latitude, longitude, altitude}
                        const lat = point.latitude || point.lat || point.Lat || 'N/A'
                        const lon = point.longitude || point.lon || point.Lng || 'N/A'
                        const alt = point.altitude || point.alt || point.Alt || 'N/A'
                        formattedData += `  ${index + 1}. Lat: ${lat}, Lon: ${lon}, ` +
                            `Alt: ${alt}\n`
                    }
                })
            }

            // Add events if available
            if (flightData.events && flightData.events.length > 0) {
                formattedData += `\nFlight Events (${flightData.events.length} total):\n`
                flightData.events.slice(0, 10).forEach((event, index) => {
                    formattedData += `  ${index + 1}. ${JSON.stringify(event)}\n`
                })
            }

            // Add flight mode changes if available
            if (flightData.flightModeChanges && flightData.flightModeChanges.length > 0) {
                formattedData += `\nFlight Mode Changes (${flightData.flightModeChanges.length} total):\n`
                flightData.flightModeChanges.slice(0, 5).forEach((mode, index) => {
                    formattedData += `  ${index + 1}. ${JSON.stringify(mode)}\n`
                })
            }
        }

        return formattedData
    }

    /**
     * Generate a summary of the flight
     */
    async generateFlightSummary (flightData, analysisResults) {
        const summaryQuery = 'Provide a comprehensive summary of this flight, including key metrics, ' +
            'notable events, and overall performance assessment.'

        return await this.generateResponse(summaryQuery, flightData, analysisResults)
    }

    /**
     * Test the API connection
     */
    async testConnection () {
        try {
            const response = await fetch(`${this.baseURL}/models`, {
                headers: {
                    Authorization: `Bearer ${this.apiKey}`
                }
            })

            if (response.ok) {
                return { success: true, message: 'OpenAI API connection successful!' }
            } else {
                const errorData = await response.json()
                return {
                    success: false,
                    message: `Connection failed: ${errorData.error?.message || 'Unknown error'}`
                }
            }
        } catch (error) {
            return {
                success: false,
                message: `Connection error: ${error.message}`
            }
        }
    }

    /**
     * Check if API key is configured
     */
    isConfigured () {
        console.log('🔑 isConfigured() called:')
        console.log('  - API Key:', this.apiKey)
        console.log('  - API Key length:', this.apiKey?.length)
        console.log('  - Starts with sk-:', this.apiKey?.startsWith('sk-'))
        console.log('  - Not placeholder:', this.apiKey !== 'sk-proj-your-openai-api-key-here')
        console.log('  - API Key type:', typeof this.apiKey)
        console.log('  - API Key includes newlines:', this.apiKey?.includes('\n'))
        console.log('  - API Key includes spaces:', this.apiKey?.includes(' '))
        console.log('  - API Key trimmed length:', this.apiKey?.trim().length)

        const result = this.apiKey && this.apiKey !== 'sk-proj-your-openai-api-key-here' &&
            this.apiKey.startsWith('sk-')
        console.log('  - Final result:', result)

        return result
    }

    /**
     * Set API key
     */
    setApiKey (apiKey) {
        this.apiKey = apiKey
        console.log('🔑 API key set:', apiKey ? 'Key provided' : 'No key')
    }
}
