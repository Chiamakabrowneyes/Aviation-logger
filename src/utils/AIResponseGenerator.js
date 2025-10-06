/* eslint-disable max-len */
/**
 * AI Response Generator
 * Generates intelligent responses based on flight data analysis using OpenAI
 */

import OpenAIService from '../services/OpenAIService.js'

export default class AIResponseGenerator {
    constructor () {
        this.openaiService = new OpenAIService()
        console.log('🔧 AIResponseGenerator Constructor:')
        console.log('  - API Key loaded:', this.openaiService.apiKey ? 'Yes' : 'No')
        console.log('  - API Key length:', this.openaiService.apiKey?.length)
        console.log('  - API Key starts with sk-:', this.openaiService.apiKey?.startsWith('sk-'))
        console.log('  - isConfigured():', this.openaiService.isConfigured())
        this.fallbackMode = !this.openaiService.isConfigured()
        console.log('  - Fallback mode:', this.fallbackMode)

        // Force OpenAI mode for testing
        this.fallbackMode = false
        console.log('  - Fallback mode (forced to false):', this.fallbackMode)

        this.responseTemplates = {
            altitude: {
                max: 'The **maximum altitude** during this flight was **{max} meters** ({maxFeet} feet).',
                range: 'The altitude range was **{range} meters** ({rangeFeet} feet), from {min} to {max} meters.',
                climbRate: 'The average climb rate was **{climbRate} m/s** ({climbRateFpm} ft/min).'
            },
            speed: {
                max: 'The **maximum speed** reached was **{max} m/s** ({maxMph} mph).',
                average: 'The average speed throughout the flight was **{average} m/s** ({averageMph} mph).'
            },
            battery: {
                voltage: 'Battery voltage started at **{startVoltage}V** and ended at **{endVoltage}V**.',
                current: 'Maximum current draw was **{maxCurrent}A** with an average of **{averageCurrent}A**.'
            },
            attitude: {
                stability: 'The aircraft showed good stability with roll variations of ±{rollRange}°, ' +
                    'pitch ±{pitchRange}°, and yaw ±{yawRange}°.'
            },
            events: {
                count: 'I found **{count} events** during this flight.',
                critical: 'There were **{criticalCount} critical events** that require attention.',
                warnings: '**{warningCount} warnings** were recorded during the flight.'
            },
            flightPath: {
                distance: 'The total flight distance was **{totalDistance} meters** ({totalDistanceKm} km).',
                waypoints: 'The flight path included **{waypoints} waypoints**.'
            }
        }

        this.insightTemplates = [
            'Based on the data, this appears to be a {flightType} flight.',
            'The flight duration was approximately {duration} minutes.',
            'The aircraft maintained good stability throughout most of the flight.',
            'Battery consumption was {batteryEfficiency}.',
            'The flight path shows {pathCharacteristic}.'
        ]
    }

    /**
     * Generate AI response based on analysis
     */
    async generateResponse (analysis, state) {
        const response = {
            text: '',
            data: {
                charts: [],
                summary: '',
                insights: []
            }
        }

        try {
            console.log('🚀 generateResponse called:')
            console.log('  - Fallback mode:', this.fallbackMode)
            console.log('  - Analysis results:', analysis.results)
            if (!this.fallbackMode) {
                // Use OpenAI for intelligent response with raw flight data
                console.log('  - Using OpenAI API with raw flight data...')
                const openaiResponse = await this.openaiService.generateResponse(
                    analysis.query,
                    state,
                    null // No pre-processed analysis results
                )
                response.text = openaiResponse.text
                console.log('  - OpenAI response received:', response.text.substring(0, 100) + '...')
            } else {
                // Fallback to template-based responses
                console.log('  - Using fallback mode...')
                response.text = await this.generateMainResponse(analysis, state)
            }
        } catch (error) {
            console.error('❌ OpenAI API Error:', error)
            console.error('❌ Error details:', error.message)
            console.error('❌ Error stack:', error.stack)
            // Fallback to template-based response
            response.text = await this.generateMainResponse(analysis, state)
            response.text += '\n\n*Note: Using fallback analysis due to API connection issues.*'
            response.text += `\n\n*Debug: ${error.message}*`
        }

        // Generate data visualizations
        response.data.charts = await this.generateCharts(analysis, state)

        // Generate summary
        response.data.summary = await this.generateSummary(analysis, state)

        // Generate insights
        response.data.insights = await this.generateInsights(analysis, state)

        return response
    }

    /**
     * Generate the main response text
     */
    async generateMainResponse (analysis, state) {
        const { query, results } = analysis
        let response = ''

        // Handle specific query types
        if (query.toLowerCase().includes('maximum altitude') ||
            query.toLowerCase().includes('max altitude')) {
            response = await this.handleAltitudeQuery(results.altitude)
        } else if (query.toLowerCase().includes('maximum speed') || query.toLowerCase().includes('max speed')) {
            response = await this.handleSpeedQuery(results.speed)
        } else if (query.toLowerCase().includes('battery')) {
            response = await this.handleBatteryQuery(results.battery)
        } else if (query.toLowerCase().includes('flight path') ||
                   query.toLowerCase().includes('trajectory')) {
            response = await this.handleFlightPathQuery(results.flightPath)
        } else if (query.toLowerCase().includes('events')) {
            response = await this.handleEventsQuery(results.events)
        } else if (query.toLowerCase().includes('attitude')) {
            response = await this.handleAttitudeQuery(results.attitude)
        } else {
            // Generic response based on available data
            response = await this.generateGenericResponse(analysis, state)
        }

        return response
    }

    /**
     * Handle altitude-specific queries
     */
    async handleAltitudeQuery (altitudeData) {
        if (!altitudeData) {
            return "I don't have altitude data available for this flight. The GPS or altitude messages may not be present in the log file."
        }

        const maxFeet = Math.round(altitudeData.max * 3.28084)
        const minFeet = Math.round(altitudeData.min * 3.28084)
        const rangeFeet = Math.round(altitudeData.range * 3.28084)
        const climbRateFpm = Math.round(altitudeData.climbRate * 196.85)

        let response = '**Altitude Analysis:**\n\n'
        response += `• **Maximum altitude:** ${altitudeData.max.toFixed(1)}m (${maxFeet}ft)\n`
        response += `• **Minimum altitude:** ${altitudeData.min.toFixed(1)}m (${minFeet}ft)\n`
        response += `• **Altitude range:** ${altitudeData.range.toFixed(1)}m (${rangeFeet}ft)\n`
        response += `• **Average climb rate:** ${altitudeData.climbRate.toFixed(2)}m/s ` +
            `(${climbRateFpm}ft/min)\n\n`

        if (altitudeData.climbRate > 5) {
            response += `The climb rate of ${altitudeData.climbRate.toFixed(2)}m/s indicates **aggressive climbing** during this flight.`
        } else if (altitudeData.climbRate > 2) {
            response += `The climb rate of ${altitudeData.climbRate.toFixed(2)}m/s shows **moderate climbing** performance.`
        } else {
            response += `The climb rate of ${altitudeData.climbRate.toFixed(2)}m/s indicates **gentle climbing** during this flight.`
        }

        return response
    }

    /**
     * Handle speed-specific queries
     */
    async handleSpeedQuery (speedData) {
        if (!speedData) {
            return "I don't have speed data available for this flight. The GPS or speed messages may not be present in the log file."
        }

        const maxMph = Math.round(speedData.max * 2.237)
        const averageMph = Math.round(speedData.average * 2.237)

        let response = '**Speed Analysis:**\n\n'
        response += `• **Maximum speed:** ${speedData.max.toFixed(1)}m/s (${maxMph}mph)\n`
        response += `• **Average speed:** ${speedData.average.toFixed(1)}m/s (${averageMph}mph)\n`
        response += `• **Speed range:** ${speedData.min.toFixed(1)} - ${speedData.max.toFixed(1)}m/s\n\n`

        if (speedData.max > 20) {
            response += `The maximum speed of ${speedData.max.toFixed(1)}m/s indicates **high-speed flight** operations.`
        } else if (speedData.max > 10) {
            response += `The maximum speed of ${speedData.max.toFixed(1)}m/s shows **moderate-speed flight** operations.`
        } else {
            response += `The maximum speed of ${speedData.max.toFixed(1)}m/s indicates **low-speed flight** operations.`
        }

        return response
    }

    /**
     * Handle battery-specific queries
     */
    async handleBatteryQuery (batteryData) {
        if (!batteryData) {
            return "I don't have battery data available for this flight. The battery status messages may not be present in the log file."
        }

        const voltageDrop = batteryData.startVoltage - batteryData.endVoltage
        const voltageDropPercent = (voltageDrop / batteryData.startVoltage) * 100

        let response = '**Battery Analysis:**\n\n'
        response += `• **Start voltage:** ${batteryData.startVoltage.toFixed(2)}V\n`
        response += `• **End voltage:** ${batteryData.endVoltage.toFixed(2)}V\n`
        response += `• **Voltage drop:** ${voltageDrop.toFixed(2)}V (${voltageDropPercent.toFixed(1)}%)\n`
        response += `• **Maximum current:** ${batteryData.maxCurrent.toFixed(2)}A\n`
        response += `• **Average current:** ${batteryData.averageCurrent.toFixed(2)}A\n\n`

        if (voltageDropPercent > 20) {
            response += `⚠️ **High voltage drop** of ${voltageDropPercent.toFixed(1)}% indicates significant battery consumption.`
        } else if (voltageDropPercent > 10) {
            response += `The voltage drop of ${voltageDropPercent.toFixed(1)}% shows **moderate battery consumption**.`
        } else {
            response += `The voltage drop of ${voltageDropPercent.toFixed(1)}% indicates **efficient battery usage**.`
        }

        return response
    }

    /**
     * Handle flight path queries
     */
    async handleFlightPathQuery (flightPathData) {
        if (!flightPathData) {
            return "I don't have flight path data available. The GPS trajectory may not be present in the log file."
        }

        const totalDistanceKm = (flightPathData.totalDistance / 1000).toFixed(2)

        let response = '**Flight Path Analysis:**\n\n'
        response += `• **Total distance:** ${flightPathData.totalDistance.toFixed(0)}m (${totalDistanceKm}km)\n`
        response += `• **Number of waypoints:** ${flightPathData.waypoints}\n\n`

        if (flightPathData.totalDistance > 10000) {
            response += `This was a **long-distance flight** covering ${totalDistanceKm}km.`
        } else if (flightPathData.totalDistance > 1000) {
            response += `This was a **medium-distance flight** covering ${totalDistanceKm}km.`
        } else {
            response += `This was a **short-distance flight** covering ${totalDistanceKm}km.`
        }

        return response
    }

    /**
     * Handle events queries
     */
    async handleEventsQuery (eventsData) {
        if (!eventsData || eventsData.count === 0) {
            return 'No significant events were recorded during this flight. The flight appears to have been uneventful.'
        }

        let response = '**Flight Events Analysis:**\n\n'
        response += `• **Total events:** ${eventsData.count}\n`
        response += `• **Critical events:** ${eventsData.critical.length}\n`
        response += `• **Warnings:** ${eventsData.warnings.length}\n\n`

        if (eventsData.critical.length > 0) {
            response += '⚠️ **Critical events detected:**\n'
            eventsData.critical.slice(0, 3).forEach(event => {
                response += `• ${event.description}\n`
            })
            if (eventsData.critical.length > 3) {
                response += `• ... and ${eventsData.critical.length - 3} more critical events\n`
            }
        }

        if (eventsData.warnings.length > 0) {
            response += '\n⚠️ **Warnings:**\n'
            eventsData.warnings.slice(0, 3).forEach(event => {
                response += `• ${event.description}\n`
            })
            if (eventsData.warnings.length > 3) {
                response += `• ... and ${eventsData.warnings.length - 3} more warnings\n`
            }
        }

        return response
    }

    /**
     * Handle attitude queries
     */
    async handleAttitudeQuery (attitudeData) {
        if (!attitudeData) {
            return "I don't have attitude data available for this flight. The attitude messages may not be present in the log file."
        }

        const rollRange = Math.abs(attitudeData.roll.max - attitudeData.roll.min)
        const pitchRange = Math.abs(attitudeData.pitch.max - attitudeData.pitch.min)
        const yawRange = Math.abs(attitudeData.yaw.max - attitudeData.yaw.min)

        let response = '**Attitude Analysis:**\n\n'
        response += '**Roll:**\n'
        response += `• Range: ${attitudeData.roll.min.toFixed(1)}° to ${attitudeData.roll.max.toFixed(1)}° (${rollRange.toFixed(1)}° total)\n`
        response += `• Average: ${attitudeData.roll.average.toFixed(1)}°\n\n`

        response += '**Pitch:**\n'
        response += `• Range: ${attitudeData.pitch.min.toFixed(1)}° to ${attitudeData.pitch.max.toFixed(1)}° (${pitchRange.toFixed(1)}° total)\n`
        response += `• Average: ${attitudeData.pitch.average.toFixed(1)}°\n\n`

        response += '**Yaw:**\n'
        response += `• Range: ${attitudeData.yaw.min.toFixed(1)}° to ${attitudeData.yaw.max.toFixed(1)}° (${yawRange.toFixed(1)}° total)\n`
        response += `• Average: ${attitudeData.yaw.average.toFixed(1)}°\n\n`

        if (rollRange < 10 && pitchRange < 10) {
            response += 'The aircraft showed **excellent stability** with minimal attitude variations.'
        } else if (rollRange < 30 && pitchRange < 30) {
            response += 'The aircraft showed **good stability** with moderate attitude variations.'
        } else {
            response += 'The aircraft showed **significant attitude variations** during this flight.'
        }

        return response
    }

    /**
     * Generate generic response for general queries
     */
    async generateGenericResponse (analysis, state) {
        const { dataTypes, results } = analysis
        let response = ''

        if (dataTypes.length === 0) {
            response = "I can help you analyze your flight data! Here's what I found:\n\n"
        } else {
            response = `Based on your query about **${dataTypes.join(', ')}**, here's what I found:\n\n`
        }

        // Add available data analysis
        if (results.altitude) {
            response += `• **Altitude:** Max ${results.altitude.max.toFixed(1)}m, Range ${results.altitude.range.toFixed(1)}m\n`
        }
        if (results.speed) {
            response += `• **Speed:** Max ${results.speed.max.toFixed(1)}m/s, Avg ${results.speed.average.toFixed(1)}m/s\n`
        }
        if (results.battery) {
            response += `• **Battery:** ${results.battery.startVoltage.toFixed(1)}V → ${results.battery.endVoltage.toFixed(1)}V\n`
        }
        if (results.events) {
            response += `• **Events:** ${results.events.count} total, ${results.events.critical.length} critical\n`
        }

        response += '\nWould you like me to provide more detailed analysis of any specific aspect?'

        return response
    }

    /**
     * Generate charts for data visualization
     */
    async generateCharts (analysis, state) {
        const charts = []
        const { dataTypes, results } = analysis

        // Generate altitude chart
        if (dataTypes.includes('altitude') && results.altitude) {
            charts.push({
                id: 'altitude-chart',
                type: 'line',
                title: 'Altitude Over Time',
                data: results.altitude.data,
                xAxis: 'time',
                yAxis: 'altitude',
                unit: 'meters'
            })
        }

        // Generate speed chart
        if (dataTypes.includes('speed') && results.speed) {
            charts.push({
                id: 'speed-chart',
                type: 'line',
                title: 'Speed Over Time',
                data: results.speed.data,
                xAxis: 'time',
                yAxis: 'speed',
                unit: 'm/s'
            })
        }

        // Generate battery chart
        if (dataTypes.includes('battery') && results.battery) {
            charts.push({
                id: 'battery-chart',
                type: 'line',
                title: 'Battery Voltage Over Time',
                data: results.battery.data,
                xAxis: 'time',
                yAxis: 'voltage',
                unit: 'volts'
            })
        }

        return charts
    }

    /**
     * Generate summary
     */
    async generateSummary (analysis, state) {
        const { results } = analysis
        let summary = ''

        if (results.altitude) {
            summary += `Flight reached ${results.altitude.max.toFixed(0)}m altitude. `
        }
        if (results.speed) {
            summary += `Maximum speed was ${results.speed.max.toFixed(1)}m/s. `
        }
        if (results.events) {
            summary += `${results.events.count} events recorded. `
        }

        return summary.trim()
    }

    /**
     * Generate insights
     */
    async generateInsights (analysis, state) {
        const insights = []
        const { results } = analysis

        if (results.altitude && results.altitude.climbRate > 5) {
            insights.push('High climb rate indicates aggressive flight maneuvers')
        }

        if (results.battery && (results.battery.startVoltage - results.battery.endVoltage) > 2) {
            insights.push('Significant battery voltage drop suggests high power consumption')
        }

        if (results.events && results.events.critical.length > 0) {
            insights.push('Critical events detected - review flight safety')
        }

        return insights
    }

    /**
     * Configure OpenAI API key
     */
    setApiKey (apiKey) {
        this.openaiService.setApiKey(apiKey)
        this.fallbackMode = !this.openaiService.isConfigured()
    }

    /**
     * Test OpenAI connection
     */
    async testConnection () {
        return await this.openaiService.testConnection()
    }

    /**
     * Check if OpenAI is configured
     */
    isConfigured () {
        return this.openaiService.isConfigured()
    }

    /**
     * Generate enhanced summary using OpenAI
     */
    async generateEnhancedSummary (flightData, analysisResults) {
        if (!this.fallbackMode) {
            try {
                const response = await this.openaiService.generateFlightSummary(flightData, analysisResults)
                return response.text
            } catch (error) {
                console.error('OpenAI Summary Error:', error)
                return await this.generateSummary({ results: analysisResults }, flightData)
            }
        }
        return await this.generateSummary({ results: analysisResults }, flightData)
    }

    /**
     * Generate safety recommendations using OpenAI
     */
    async generateSafetyRecommendations (flightData, analysisResults) {
        if (!this.fallbackMode) {
            try {
                const response = await this.openaiService.generateSafetyRecommendations(flightData, analysisResults)
                return response.text
            } catch (error) {
                console.error('OpenAI Safety Error:', error)
                return 'Unable to generate safety recommendations due to API connection issues.'
            }
        }
        return 'OpenAI API not configured. Please set your API key to get intelligent safety recommendations.'
    }
}
