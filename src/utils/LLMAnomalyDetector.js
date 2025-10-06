/**
 * LLM-Powered Anomaly Detection System
 * Uses OpenAI GPT to intelligently detect and analyze flight anomalies
 */

export default class LLMAnomalyDetector {
    constructor (openaiService) {
        this.openaiService = openaiService
        this.anomalyTypes = {
            GPS: 'GPS_NAVIGATION',
            ATTITUDE: 'ATTITUDE_CONTROL',
            POWER: 'POWER_SYSTEM',
            COMMUNICATION: 'COMMUNICATION_LINK',
            SYSTEM: 'SYSTEM_HEALTH',
            PERFORMANCE: 'FLIGHT_PERFORMANCE'
        }
        this.severityLevels = {
            CRITICAL: 'CRITICAL',
            WARNING: 'WARNING',
            INFO: 'INFO'
        }
    }

    /**
     * Main anomaly detection method
     */
    async detectAnomalies (flightData, context = {}) {
        console.log('🔍 LLM Anomaly Detection Started')
        console.log('  - Flight data available:', !!flightData)
        console.log('  - Context:', context)

        try {
            const prompt = this.buildAnomalyDetectionPrompt(flightData, context)
            console.log('  - Anomaly detection prompt built')

            const response = await this.openaiService.generateResponse(
                prompt,
                flightData,
                { analysisType: 'anomaly_detection' }
            )

            console.log('  - LLM response received:', response.text.substring(0, 200) + '...')

            const anomalies = this.parseAnomalyResponse(response.text)
            console.log('  - Anomalies parsed:', anomalies.total || 0)

            return anomalies
        } catch (error) {
            console.error('❌ LLM Anomaly Detection Error:', error)
            return this.getFallbackAnomalyResponse(error)
        }
    }

    /**
     * Build the anomaly detection prompt for the LLM
     */
    buildAnomalyDetectionPrompt (flightData, context) {
        const missionType = context.missionType || 'General Flight'
        const vehicleType = context.vehicleType || 'Unknown UAV'
        const duration = context.duration || 'Unknown'
        const environment = context.environment || 'Unknown'

        return `You are an expert flight safety analyst and anomaly detection specialist. 
Analyze the following MAVLink flight data for anomalies, safety concerns, and performance issues.

FLIGHT CONTEXT:
- Mission Type: ${missionType}
- Vehicle: ${vehicleType}
- Flight Duration: ${duration}
- Environment: ${environment}
- Log Type: ${flightData.logType || 'Unknown'}

FLIGHT DATA ANALYSIS:
${this.formatFlightDataForAnomalyDetection(flightData)}

ANOMALY DETECTION REQUIREMENTS:
1. Identify deviations from normal flight patterns
2. Detect safety-critical issues that could lead to incidents
3. Find performance anomalies affecting mission success
4. Identify system health issues requiring attention
5. Correlate related anomalies across different systems

ANOMALY CLASSIFICATION:
- CRITICAL: Immediate safety threat, potential for incident/failure
- WARNING: Safety concern, requires attention, may lead to problems
- INFO: Performance issue, optimization opportunity, monitoring needed

ANOMALY TYPES:
- GPS_NAVIGATION: GPS signal issues, position accuracy, navigation problems
- ATTITUDE_CONTROL: Roll/pitch/yaw anomalies, control oscillations, stability issues
- POWER_SYSTEM: Battery issues, voltage drops, power failures, current spikes
- COMMUNICATION_LINK: Message loss, signal degradation, communication failures
- SYSTEM_HEALTH: Sensor failures, temperature issues, hardware problems
- FLIGHT_PERFORMANCE: Efficiency issues, mission performance, operational concerns

RESPONSE FORMAT (JSON):
{
  "anomalies": [
    {
      "id": "anomaly_001",
      "type": "GPS_SIGNAL_LOSS",
      "severity": "CRITICAL",
      "timestamp": "15:23:45",
      "duration": 27000,
      "description": "Complete GPS signal loss for 27 seconds",
      "impact": "Loss of navigation capability, potential for position drift",
      "rootCause": "Possible antenna obstruction or satellite visibility issue",
      "recommendation": "Check GPS antenna connection and verify clear sky view",
      "confidence": 0.95,
      "parameters": {
        "satelliteCount": 0,
        "hdop": 99.9,
        "fixType": 0
      }
    }
  ],
  "summary": {
    "totalAnomalies": 3,
    "criticalCount": 1,
    "warningCount": 2,
    "infoCount": 0,
    "safetyScore": 6.5,
    "overallAssessment": "Flight had significant anomalies requiring investigation"
  },
  "recommendations": [
    "Check GPS antenna before next flight",
    "Review flight controller logs for control issues",
    "Test battery under load"
  ]
}

Analyze the flight data thoroughly and provide a comprehensive anomaly report.`
    }

    /**
     * Format flight data specifically for anomaly detection
     */
    formatFlightDataForAnomalyDetection (flightData) {
        let formattedData = ''

        if (flightData.messages) {
            // Get all available message types
            const allMessageTypes = Object.keys(flightData.messages)
            formattedData += `Available Message Types: ${allMessageTypes.join(', ')}\n\n`

            // Focus on key systems for anomaly detection
            const keySystems = ['GPS', 'ATT', 'BAT', 'EV', 'STAT', 'MODE', 'CMD', 'IMU', 'BARO']

            for (const system of keySystems) {
                const systemMessages = allMessageTypes.filter(type =>
                    type.includes(system) || type.includes(system.toLowerCase())
                )

                if (systemMessages.length > 0) {
                    formattedData += `${system} System Data:\n`

                    for (const messageType of systemMessages.slice(0, 2)) {
                        const messages = flightData.messages[messageType]
                        if (messages && messages.length > 0) {
                            const sampleSize = Math.min(5, messages.length)
                            const sampleMessages = messages.slice(0, sampleSize)

                            formattedData += `  ${messageType} (${messages.length} messages, showing ${sampleSize}):\n`
                            sampleMessages.forEach((msg, index) => {
                                const keyFields = this.extractAnomalyRelevantFields(msg, messageType)
                                formattedData += `    ${index + 1}. ${JSON.stringify(keyFields)}\n`
                            })
                        }
                    }
                    formattedData += '\n'
                }
            }
        }

        // Add trajectory data for spatial anomaly detection
        if (flightData.currentTrajectory && flightData.currentTrajectory.length > 0) {
            formattedData += `Flight Trajectory (${flightData.currentTrajectory.length} points):\n`
            const sampleSize = Math.min(10, flightData.currentTrajectory.length)
            const sampleTrajectory = flightData.currentTrajectory.slice(0, sampleSize)

            sampleTrajectory.forEach((point, index) => {
                if (Array.isArray(point)) {
                    formattedData += `  ${index + 1}. Lon: ${point[0]}, Lat: ${point[1]}, ` +
                        `Alt: ${point[2]}, Time: ${point[3]}\n`
                } else {
                    const lat = point.latitude || point.lat || point.Lat || 'N/A'
                    const lon = point.longitude || point.lon || point.Lng || 'N/A'
                    const alt = point.altitude || point.alt || point.Alt || 'N/A'
                    formattedData += `  ${index + 1}. Lat: ${lat}, Lon: ${lon}, Alt: ${alt}\n`
                }
            })
            formattedData += '\n'
        }

        // Add events for temporal anomaly detection
        if (flightData.events && flightData.events.length > 0) {
            formattedData += `Flight Events (${flightData.events.length} total):\n`
            flightData.events.slice(0, 10).forEach((event, index) => {
                formattedData += `  ${index + 1}. ${JSON.stringify(event)}\n`
            })
            formattedData += '\n'
        }

        // Add flight mode changes
        if (flightData.flightModeChanges && flightData.flightModeChanges.length > 0) {
            formattedData += `Flight Mode Changes (${flightData.flightModeChanges.length} total):\n`
            flightData.flightModeChanges.slice(0, 5).forEach((mode, index) => {
                formattedData += `  ${index + 1}. ${JSON.stringify(mode)}\n`
            })
            formattedData += '\n'
        }

        return formattedData
    }

    /**
     * Extract fields relevant for anomaly detection
     */
    extractAnomalyRelevantFields (msg, messageType) {
        const keyFields = {}

        // GPS-related fields
        if (messageType.includes('GPS') || messageType.includes('POSITION')) {
            if (msg.altitude !== undefined) keyFields.altitude = msg.altitude
            if (msg.Alt !== undefined) keyFields.Alt = msg.Alt
            if (msg.alt !== undefined) keyFields.alt = msg.alt
            if (msg.latitude !== undefined) keyFields.latitude = msg.latitude
            if (msg.Lat !== undefined) keyFields.Lat = msg.Lat
            if (msg.lat !== undefined) keyFields.lat = msg.lat
            if (msg.longitude !== undefined) keyFields.longitude = msg.longitude
            if (msg.Lng !== undefined) keyFields.Lng = msg.Lng
            if (msg.lon !== undefined) keyFields.lon = msg.lon
            if (msg.groundspeed !== undefined) keyFields.groundspeed = msg.groundspeed
            if (msg.speed !== undefined) keyFields.speed = msg.speed
            if (msg.Spd !== undefined) keyFields.Spd = msg.Spd
            if (msg.Status !== undefined) keyFields.Status = msg.Status
            if (msg.status !== undefined) keyFields.status = msg.status
            if (msg.satellites !== undefined) keyFields.satellites = msg.satellites
            if (msg.hdop !== undefined) keyFields.hdop = msg.hdop
            if (msg.fixType !== undefined) keyFields.fixType = msg.fixType
        }

        // Attitude-related fields
        if (messageType.includes('ATT') || messageType.includes('ATTITUDE')) {
            if (msg.roll !== undefined) keyFields.roll = msg.roll
            if (msg.pitch !== undefined) keyFields.pitch = msg.pitch
            if (msg.yaw !== undefined) keyFields.yaw = msg.yaw
            if (msg.heading !== undefined) keyFields.heading = msg.heading
            if (msg.Roll !== undefined) keyFields.Roll = msg.Roll
            if (msg.Pitch !== undefined) keyFields.Pitch = msg.Pitch
            if (msg.Yaw !== undefined) keyFields.Yaw = msg.Yaw
        }

        // Battery-related fields
        if (messageType.includes('BAT') || messageType.includes('BATTERY') || messageType.includes('POWER')) {
            if (msg.voltage !== undefined) keyFields.voltage = msg.voltage
            if (msg.current !== undefined) keyFields.current = msg.current
            if (msg.capacity !== undefined) keyFields.capacity = msg.capacity
            if (msg.remaining !== undefined) keyFields.remaining = msg.remaining
            if (msg.Volt !== undefined) keyFields.Volt = msg.Volt
            if (msg.Curr !== undefined) keyFields.Curr = msg.Curr
        }

        // System health fields
        if (msg.temperature !== undefined) keyFields.temperature = msg.temperature
        if (msg.temp !== undefined) keyFields.temp = msg.temp
        if (msg.time_boot_ms !== undefined) {
            keyFields.time_boot_ms = msg.time_boot_ms // eslint-disable-line camelcase
        }

        return keyFields
    }

    /**
     * Parse LLM response into structured anomaly data
     */
    parseAnomalyResponse (responseText) {
        try {
            // Try to extract JSON from the response
            const jsonMatch = responseText.match(/\{[\s\S]*\}/)
            if (jsonMatch) {
                const parsed = JSON.parse(jsonMatch[0])
                return this.validateAnomalyResponse(parsed)
            } else {
                // Fallback: parse text response
                return this.parseTextAnomalyResponse(responseText)
            }
        } catch (error) {
            console.error('❌ Error parsing anomaly response:', error)
            return this.getFallbackAnomalyResponse(error)
        }
    }

    /**
     * Validate and structure the parsed anomaly response
     */
    validateAnomalyResponse (parsed) {
        const anomalies = parsed.anomalies || []
        const summary = parsed.summary || {}

        return {
            anomalies: anomalies.map(anomaly => ({
                id: anomaly.id || `anomaly_${Date.now()}`,
                type: anomaly.type || 'UNKNOWN',
                severity: anomaly.severity || 'INFO',
                timestamp: anomaly.timestamp || 'Unknown',
                duration: anomaly.duration || 0,
                description: anomaly.description || 'Anomaly detected',
                impact: anomaly.impact || 'Unknown impact',
                rootCause: anomaly.rootCause || 'Unknown cause',
                recommendation: anomaly.recommendation || 'Review flight data',
                confidence: anomaly.confidence || 0.5,
                parameters: anomaly.parameters || {}
            })),
            summary: {
                totalAnomalies: summary.totalAnomalies || anomalies.length,
                criticalCount: summary.criticalCount || anomalies.filter(a => a.severity === 'CRITICAL').length,
                warningCount: summary.warningCount || anomalies.filter(a => a.severity === 'WARNING').length,
                infoCount: summary.infoCount || anomalies.filter(a => a.severity === 'INFO').length,
                safetyScore: summary.safetyScore || 8.0,
                overallAssessment: summary.overallAssessment || 'Flight analysis complete'
            },
            recommendations: parsed.recommendations || [],
            rawResponse: parsed
        }
    }

    /**
     * Parse text-based anomaly response (fallback)
     */
    parseTextAnomalyResponse (responseText) {
        // Simple text parsing for fallback
        const anomalies = []
        const lines = responseText.split('\n')

        let currentAnomaly = null
        for (const line of lines) {
            if (line.includes('CRITICAL') || line.includes('WARNING') || line.includes('INFO')) {
                if (currentAnomaly) anomalies.push(currentAnomaly)
                currentAnomaly = {
                    id: `anomaly_${anomalies.length + 1}`,
                    type: 'UNKNOWN',
                    severity: line.includes('CRITICAL')
                        ? 'CRITICAL'
                        : line.includes('WARNING') ? 'WARNING' : 'INFO',
                    description: line.trim(),
                    confidence: 0.7
                }
            }
        }
        if (currentAnomaly) anomalies.push(currentAnomaly)

        return {
            anomalies,
            summary: {
                totalAnomalies: anomalies.length,
                criticalCount: anomalies.filter(a => a.severity === 'CRITICAL').length,
                warningCount: anomalies.filter(a => a.severity === 'WARNING').length,
                infoCount: anomalies.filter(a => a.severity === 'INFO').length,
                safetyScore: 7.0,
                overallAssessment: 'Anomaly analysis completed'
            },
            recommendations: ['Review flight data for additional details'],
            rawResponse: responseText
        }
    }

    /**
     * Get fallback response when LLM fails
     */
    getFallbackAnomalyResponse (error) {
        return {
            anomalies: [{
                id: 'fallback_anomaly',
                type: 'SYSTEM_ERROR',
                severity: 'WARNING',
                timestamp: new Date().toISOString(),
                duration: 0,
                description: 'Anomaly detection system encountered an error',
                impact: 'Manual review recommended',
                rootCause: 'LLM service unavailable',
                recommendation: 'Check system connectivity and try again',
                confidence: 0.3,
                parameters: { error: error.message }
            }],
            summary: {
                totalAnomalies: 1,
                criticalCount: 0,
                warningCount: 1,
                infoCount: 0,
                safetyScore: 5.0,
                overallAssessment: 'Anomaly detection failed - manual review required'
            },
            recommendations: ['Check system connectivity', 'Review flight data manually'],
            rawResponse: null,
            error: error.message
        }
    }

    /**
     * Check if a query is related to anomaly detection
     */
    isAnomalyQuery (query) {
        const anomalyKeywords = [
            'anomaly', 'anomalies', 'problem', 'problems', 'issue', 'issues',
            'error', 'errors', 'failure', 'failures', 'warning', 'warnings',
            'critical', 'dangerous', 'unsafe', 'abnormal', 'unusual',
            'what went wrong', 'what happened', 'safety concern', 'safety concerns'
        ]

        const lowerQuery = query.toLowerCase()
        return anomalyKeywords.some(keyword => lowerQuery.includes(keyword))
    }

    /**
     * Format anomaly data for display
     */
    formatAnomalyForDisplay (anomaly) {
        const severityEmoji = {
            CRITICAL: '🚨',
            WARNING: '⚠️',
            INFO: 'ℹ️'
        }

        return `${severityEmoji[anomaly.severity]} **${anomaly.severity}**: ${anomaly.description}

**Impact**: ${anomaly.impact}
**Root Cause**: ${anomaly.rootCause}
**Recommendation**: ${anomaly.recommendation}
**Confidence**: ${(anomaly.confidence * 100).toFixed(0)}%`
    }
}
