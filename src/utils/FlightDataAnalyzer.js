/* eslint-disable max-len, no-unused-vars */
/**
 * Flight Data Analyzer
 * Analyzes flight data and user queries to provide intelligent insights
 */

export default class FlightDataAnalyzer {
    constructor () {
        this.queryPatterns = {
            altitude: [
                /max(imum)?\s+altitude/i,
                /highest\s+altitude/i,
                /peak\s+altitude/i,
                /altitude\s+range/i,
                /climb(ing)?\s+rate/i,
                /descent\s+rate/i
            ],
            speed: [
                /max(imum)?\s+speed/i,
                /fastest\s+speed/i,
                /top\s+speed/i,
                /average\s+speed/i,
                /ground\s+speed/i,
                /airspeed/i
            ],
            battery: [
                /battery/i,
                /voltage/i,
                /current/i,
                /power/i,
                /consumption/i,
                /remaining/i
            ],
            flightPath: [
                /flight\s+path/i,
                /trajectory/i,
                /route/i,
                /waypoints/i,
                /navigation/i,
                /gps\s+track/i
            ],
            events: [
                /events/i,
                /incidents/i,
                /errors/i,
                /warnings/i,
                /failures/i,
                /problems/i
            ],
            performance: [
                /performance/i,
                /efficiency/i,
                /fuel/i,
                /consumption/i,
                /endurance/i,
                /range/i
            ],
            attitude: [
                /attitude/i,
                /pitch/i,
                /roll/i,
                /yaw/i,
                /orientation/i,
                /angle/i
            ],
            weather: [
                /weather/i,
                /wind/i,
                /temperature/i,
                /pressure/i,
                /humidity/i
            ]
        }
    }

    /**
     * Analyze user query and extract relevant data
     */
    async analyzeQuery (query, state) {
        const analysis = {
            query: query,
            intent: this.extractIntent(query),
            dataTypes: this.identifyDataTypes(query),
            parameters: this.extractParameters(query),
            context: this.getContext(state),
            confidence: 0,
            results: {}
        }

        // Extract relevant flight data based on identified data types
        if (analysis.dataTypes.includes('altitude')) {
            analysis.results.altitude = this.extractAltitudeAnalysis(state)
        }
        if (analysis.dataTypes.includes('speed')) {
            analysis.results.speed = this.extractSpeedAnalysis(state)
        }
        if (analysis.dataTypes.includes('battery')) {
            analysis.results.battery = this.extractBatteryAnalysis(state)
        }
        if (analysis.dataTypes.includes('attitude')) {
            analysis.results.attitude = this.extractAttitudeAnalysis(state)
        }
        if (analysis.dataTypes.includes('events')) {
            analysis.results.events = this.extractEventsAnalysis(state)
        }
        if (analysis.dataTypes.includes('flightPath')) {
            analysis.results.flightPath = this.extractFlightPathAnalysis(state)
        }

        // Calculate confidence based on query clarity and available data
        analysis.confidence = this.calculateConfidence(analysis, state)

        return analysis
    }

    /**
     * Extract the main intent from the query
     */
    extractIntent (query) {
        const lowerQuery = query.toLowerCase()

        // Check for question words
        if (lowerQuery.includes('what')) return 'question'
        if (lowerQuery.includes('how')) return 'question'
        if (lowerQuery.includes('when')) return 'question'
        if (lowerQuery.includes('where')) return 'question'
        if (lowerQuery.includes('why')) return 'question'
        if (lowerQuery.includes('show')) return 'visualization'
        if (lowerQuery.includes('display')) return 'visualization'
        if (lowerQuery.includes('plot')) return 'visualization'
        if (lowerQuery.includes('graph')) return 'visualization'
        if (lowerQuery.includes('analyze')) return 'analysis'
        if (lowerQuery.includes('compare')) return 'comparison'
        if (lowerQuery.includes('summary')) return 'summary'

        return 'question'
    }

    /**
     * Identify what types of data the query is asking about
     */
    identifyDataTypes (query) {
        const dataTypes = []
        const lowerQuery = query.toLowerCase()

        for (const [type, patterns] of Object.entries(this.queryPatterns)) {
            if (patterns.some(pattern => pattern.test(lowerQuery))) {
                dataTypes.push(type)
            }
        }

        return dataTypes
    }

    /**
     * Extract specific parameters from the query
     */
    extractParameters (query) {
        const parameters = {}

        // Extract numbers
        const numbers = query.match(/\d+(?:\.\d+)?/g)
        if (numbers) {
            parameters.numbers = numbers.map(n => parseFloat(n))
        }

        // Extract time references
        if (query.match(/start|beginning|takeoff/i)) {
            parameters.timeReference = 'start'
        } else if (query.match(/end|finish|landing/i)) {
            parameters.timeReference = 'end'
        } else if (query.match(/middle|mid|center/i)) {
            parameters.timeReference = 'middle'
        }

        // Extract units
        if (query.match(/meters?|m\b/i)) {
            parameters.unit = 'meters'
        } else if (query.match(/feet?|ft\b/i)) {
            parameters.unit = 'feet'
        } else if (query.match(/mph|miles?\s+per\s+hour/i)) {
            parameters.speedUnit = 'mph'
        } else if (query.match(/kmh|km\/h|kilometers?\s+per\s+hour/i)) {
            parameters.speedUnit = 'kmh'
        }

        return parameters
    }

    /**
     * Get context about the current flight data
     */
    getContext (state) {
        const context = {
            hasData: !!(state.messages && Object.keys(state.messages).length > 0),
            logType: state.logType,
            file: state.file,
            messageTypes: state.messageTypes ? Object.keys(state.messageTypes) : [],
            availableData: {}
        }

        if (state.messages) {
            // Analyze available message types
            context.availableData.messageTypes = Object.keys(state.messages)

            // Check for specific data types
            context.availableData.hasGPS = this.hasMessageType(state.messages, ['GPS', 'GLOBAL_POSITION_INT'])
            context.availableData.hasAttitude = this.hasMessageType(state.messages, ['ATT', 'ATTITUDE'])
            context.availableData.hasBattery = this.hasMessageType(state.messages, ['BAT', 'BATTERY_STATUS', 'SYS_STATUS'])
            context.availableData.hasEvents = this.hasMessageType(state.messages, ['EV', 'STAT', 'STATUSTEXT'])
            context.availableData.hasMission = this.hasMessageType(state.messages, ['CMD', 'MISSION'])
        }

        return context
    }

    /**
     * Check if messages contain specific message types
     */
    hasMessageType (messages, types) {
        return types.some(type => messages[type] && messages[type].length > 0)
    }

    /**
     * Calculate confidence score for the analysis
     */
    calculateConfidence (analysis, state) {
        let confidence = 0.5 // Base confidence

        // Increase confidence if we have relevant data
        if (analysis.dataTypes.length > 0) {
            confidence += 0.2
        }

        // Increase confidence if we have the required data
        if (analysis.context.hasData) {
            confidence += 0.2
        }

        // Increase confidence for specific data types
        if (analysis.dataTypes.includes('altitude') && analysis.context.availableData.hasGPS) {
            confidence += 0.1
        }
        if (analysis.dataTypes.includes('attitude') && analysis.context.availableData.hasAttitude) {
            confidence += 0.1
        }
        if (analysis.dataTypes.includes('battery') && analysis.context.availableData.hasBattery) {
            confidence += 0.1
        }

        return Math.min(confidence, 1.0)
    }

    /**
     * Analyze specific flight data based on query
     */
    analyzeFlightData (query, state) {
        const analysis = {
            results: {},
            charts: [],
            summary: '',
            insights: []
        }

        const dataTypes = this.identifyDataTypes(query)

        for (const dataType of dataTypes) {
            switch (dataType) {
            case 'altitude':
                analysis.results.altitude = this.analyzeAltitude(state)
                break
            case 'speed':
                analysis.results.speed = this.analyzeSpeed(state)
                break
            case 'battery':
                analysis.results.battery = this.analyzeBattery(state)
                break
            case 'attitude':
                analysis.results.attitude = this.analyzeAttitude(state)
                break
            case 'events':
                analysis.results.events = this.analyzeEvents(state)
                break
            case 'flightPath':
                analysis.results.flightPath = this.analyzeFlightPath(state)
                break
            }
        }

        return analysis
    }

    /**
     * Analyze altitude data
     */
    analyzeAltitude (state) {
        const altitudeData = this.getAltitudeData(state)
        if (!altitudeData || altitudeData.length === 0) {
            return null
        }

        const altitudes = altitudeData.map(d => d.altitude)
        const times = altitudeData.map(d => d.time)

        return {
            max: Math.max(...altitudes),
            min: Math.min(...altitudes),
            average: altitudes.reduce((a, b) => a + b, 0) / altitudes.length,
            range: Math.max(...altitudes) - Math.min(...altitudes),
            climbRate: this.calculateClimbRate(altitudeData),
            data: altitudeData
        }
    }

    /**
     * Analyze speed data
     */
    analyzeSpeed (state) {
        const speedData = this.getSpeedData(state)
        if (!speedData || speedData.length === 0) {
            return null
        }

        const speeds = speedData.map(d => d.speed)

        return {
            max: Math.max(...speeds),
            min: Math.min(...speeds),
            average: speeds.reduce((a, b) => a + b, 0) / speeds.length,
            data: speedData
        }
    }

    /**
     * Analyze battery data
     */
    analyzeBattery (state) {
        const batteryData = this.getBatteryData(state)
        if (!batteryData || batteryData.length === 0) {
            return null
        }

        const voltages = batteryData.map(d => d.voltage)
        const currents = batteryData.map(d => d.current)

        return {
            startVoltage: voltages[0],
            endVoltage: voltages[voltages.length - 1],
            minVoltage: Math.min(...voltages),
            maxCurrent: Math.max(...currents),
            averageCurrent: currents.reduce((a, b) => a + b, 0) / currents.length,
            data: batteryData
        }
    }

    /**
     * Analyze attitude data
     */
    analyzeAttitude (state) {
        const attitudeData = this.getAttitudeData(state)
        if (!attitudeData || attitudeData.length === 0) {
            return null
        }

        const rolls = attitudeData.map(d => d.roll)
        const pitches = attitudeData.map(d => d.pitch)
        const yaws = attitudeData.map(d => d.yaw)

        return {
            roll: {
                max: Math.max(...rolls),
                min: Math.min(...rolls),
                average: rolls.reduce((a, b) => a + b, 0) / rolls.length
            },
            pitch: {
                max: Math.max(...pitches),
                min: Math.min(...pitches),
                average: pitches.reduce((a, b) => a + b, 0) / pitches.length
            },
            yaw: {
                max: Math.max(...yaws),
                min: Math.min(...yaws),
                average: yaws.reduce((a, b) => a + b, 0) / yaws.length
            },
            data: attitudeData
        }
    }

    /**
     * Analyze flight events
     */
    analyzeEvents (state) {
        const events = []

        if (state.events && state.events.length > 0) {
            events.push(...state.events)
        }

        if (state.flightModeChanges && state.flightModeChanges.length > 0) {
            events.push(...state.flightModeChanges.map(change => ({
                type: 'mode_change',
                time: change.time,
                description: `Flight mode changed to ${change.mode}`,
                severity: 'info'
            })))
        }

        return {
            count: events.length,
            events: events.sort((a, b) => a.time - b.time),
            critical: events.filter(e => e.severity === 'critical' || e.severity === 'error'),
            warnings: events.filter(e => e.severity === 'warning')
        }
    }

    /**
     * Analyze flight path
     */
    analyzeFlightPath (state) {
        if (!state.currentTrajectory || state.currentTrajectory.length === 0) {
            return null
        }

        const trajectory = state.currentTrajectory
        const distances = []

        for (let i = 1; i < trajectory.length; i++) {
            const dist = this.calculateDistance(
                trajectory[i - 1].lat, trajectory[i - 1].lon,
                trajectory[i].lat, trajectory[i].lon
            )
            distances.push(dist)
        }

        return {
            totalDistance: distances.reduce((a, b) => a + b, 0),
            waypoints: trajectory.length,
            data: trajectory
        }
    }

    /**
     * Helper methods to extract data from state
     */
    getAltitudeData (state) {
        if (state.messages?.GPS) {
            return state.messages.GPS.map((msg, index) => ({
                time: msg.time_boot_ms || index,
                altitude: msg.Alt || msg.altitude || 0
            }))
        }
        if (state.messages?.GLOBAL_POSITION_INT) {
            return state.messages.GLOBAL_POSITION_INT.map((msg, index) => ({
                time: msg.time_boot_ms || index,
                altitude: msg.alt || msg.altitude || 0
            }))
        }
        return null
    }

    getSpeedData (state) {
        if (state.messages?.GPS) {
            return state.messages.GPS.map((msg, index) => ({
                time: msg.time_boot_ms || index,
                speed: msg.Spd || msg.speed || 0
            }))
        }
        if (state.messages?.VFR_HUD) {
            return state.messages.VFR_HUD.map((msg, index) => ({
                time: msg.time_boot_ms || index,
                speed: msg.groundspeed || 0
            }))
        }
        return null
    }

    getBatteryData (state) {
        if (state.messages?.BAT) {
            return state.messages.BAT.map((msg, index) => ({
                time: msg.time_boot_ms || index,
                voltage: msg.Volt || msg.voltage || 0,
                current: msg.Curr || msg.current || 0
            }))
        }
        if (state.messages?.BATTERY_STATUS) {
            return state.messages.BATTERY_STATUS.map((msg, index) => ({
                time: msg.time_boot_ms || index,
                voltage: msg.voltage_battery || 0,
                current: msg.current_battery || 0
            }))
        }
        return null
    }

    getAttitudeData (state) {
        if (state.messages?.ATT) {
            return state.messages.ATT.map((msg, index) => ({
                time: msg.time_boot_ms || index,
                roll: msg.Roll || msg.roll || 0,
                pitch: msg.Pitch || msg.pitch || 0,
                yaw: msg.Yaw || msg.yaw || 0
            }))
        }
        if (state.messages?.ATTITUDE) {
            return state.messages.ATTITUDE.map((msg, index) => ({
                time: msg.time_boot_ms || index,
                roll: msg.roll || 0,
                pitch: msg.pitch || 0,
                yaw: msg.yaw || 0
            }))
        }
        return null
    }

    getTrajectoryData (state) {
        if (state.messages?.GPS) {
            return state.messages.GPS.map((msg, index) => ({
                time: msg.time_boot_ms || index,
                latitude: msg.Lat || msg.latitude || 0,
                longitude: msg.Lng || msg.longitude || 0,
                altitude: msg.Alt || msg.altitude || 0
            }))
        }
        if (state.messages?.['GPS[0]']) {
            return state.messages['GPS[0]'].map((msg, index) => ({
                time: msg.time_boot_ms || index,
                latitude: msg.Lat || msg.latitude || 0,
                longitude: msg.Lng || msg.longitude || 0,
                altitude: msg.Alt || msg.altitude || 0
            }))
        }
        if (state.messages?.GLOBAL_POSITION_INT) {
            return state.messages.GLOBAL_POSITION_INT.map((msg, index) => ({
                time: msg.time_boot_ms || index,
                latitude: msg.lat / 1e7 || 0, // Convert from degrees * 1e7
                longitude: msg.lon / 1e7 || 0, // Convert from degrees * 1e7
                altitude: msg.alt / 1000 || 0 // Convert from mm to meters
            }))
        }
        return null
    }

    /**
     * Calculate climb rate
     */
    calculateClimbRate (altitudeData) {
        if (altitudeData.length < 2) return 0

        const rates = []
        for (let i = 1; i < altitudeData.length; i++) {
            const timeDiff = (altitudeData[i].time - altitudeData[i - 1].time) / 1000 // Convert to seconds
            const altDiff = altitudeData[i].altitude - altitudeData[i - 1].altitude
            if (timeDiff > 0) {
                rates.push(altDiff / timeDiff)
            }
        }

        return rates.length > 0 ? rates.reduce((a, b) => a + b, 0) / rates.length : 0
    }

    /**
     * Calculate distance between two GPS coordinates
     */
    calculateDistance (lat1, lon1, lat2, lon2) {
        // Validate inputs
        if (typeof lat1 !== 'number' || typeof lon1 !== 'number' ||
            typeof lat2 !== 'number' || typeof lon2 !== 'number' ||
            isNaN(lat1) || isNaN(lon1) || isNaN(lat2) || isNaN(lon2)) {
            console.warn('Invalid coordinates:', { lat1, lon1, lat2, lon2 })
            return 0
        }

        const R = 6371e3 // Earth's radius in meters
        const φ1 = lat1 * Math.PI / 180
        const φ2 = lat2 * Math.PI / 180
        const Δφ = (lat2 - lat1) * Math.PI / 180
        const Δλ = (lon2 - lon1) * Math.PI / 180

        const a = Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
                Math.cos(φ1) * Math.cos(φ2) *
                Math.sin(Δλ / 2) * Math.sin(Δλ / 2)
        const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))

        return R * c
    }

    /**
     * Extract altitude analysis from flight data
     */
    extractAltitudeAnalysis (state) {
        const altitudeData = this.getAltitudeData(state)
        if (!altitudeData || altitudeData.length === 0) return null

        const altitudes = altitudeData.map(d => d.altitude)
        const max = Math.max(...altitudes)
        const min = Math.min(...altitudes)
        const range = max - min

        // Calculate average climb rate
        let climbRate = 0
        if (altitudeData.length > 1) {
            const totalTime = (altitudeData[altitudeData.length - 1].time - altitudeData[0].time) / 1000
            const totalAltitudeChange = altitudes[altitudes.length - 1] - altitudes[0]
            if (totalTime > 0) {
                climbRate = totalAltitudeChange / totalTime
            }
        }

        return {
            max,
            min,
            range,
            climbRate,
            unit: 'meters'
        }
    }

    /**
     * Extract speed analysis from flight data
     */
    extractSpeedAnalysis (state) {
        const speedData = this.getSpeedData(state)
        if (!speedData || speedData.length === 0) return null

        const speeds = speedData.map(d => d.speed)
        const max = Math.max(...speeds)
        const min = Math.min(...speeds)
        const average = speeds.reduce((a, b) => a + b, 0) / speeds.length

        return {
            max,
            min,
            average,
            unit: 'm/s'
        }
    }

    /**
     * Extract battery analysis from flight data
     */
    extractBatteryAnalysis (state) {
        const batteryData = this.getBatteryData(state)
        if (!batteryData || batteryData.length === 0) return null

        const voltages = batteryData.map(d => d.voltage)
        const currents = batteryData.map(d => d.current)
        const startVoltage = voltages[0]
        const endVoltage = voltages[voltages.length - 1]
        const maxCurrent = Math.max(...currents)
        const averageCurrent = currents.reduce((a, b) => a + b, 0) / currents.length

        return {
            startVoltage,
            endVoltage,
            maxCurrent,
            averageCurrent,
            voltageUnit: 'V',
            currentUnit: 'A'
        }
    }

    /**
     * Extract attitude analysis from flight data
     */
    extractAttitudeAnalysis (state) {
        const attitudeData = this.getAttitudeData(state)
        if (!attitudeData || attitudeData.length === 0) return null

        const rolls = attitudeData.map(d => d.roll)
        const pitches = attitudeData.map(d => d.pitch)
        const yaws = attitudeData.map(d => d.yaw)

        return {
            roll: {
                min: Math.min(...rolls),
                max: Math.max(...rolls)
            },
            pitch: {
                min: Math.min(...pitches),
                max: Math.max(...pitches)
            },
            yaw: {
                min: Math.min(...yaws),
                max: Math.max(...yaws)
            },
            unit: 'degrees'
        }
    }

    /**
     * Extract events analysis from flight data
     */
    extractEventsAnalysis (state) {
        if (!state.events || state.events.length === 0) return null

        const criticalEvents = state.events.filter(e => e.type === 'CRITICAL')
        const warnings = state.events.filter(e => e.type === 'WARNING')

        return {
            count: state.events.length,
            critical: criticalEvents,
            warnings: warnings,
            criticalCount: criticalEvents.length,
            warningCount: warnings.length
        }
    }

    /**
     * Extract flight path analysis from flight data
     */
    extractFlightPathAnalysis (state) {
        console.log('🗺️ extractFlightPathAnalysis:')
        console.log('  - State currentTrajectory:', state.currentTrajectory)
        console.log('  - State timeTrajectory:', state.timeTrajectory)

        // Try to get trajectory data from messages first
        const trajectoryData = this.getTrajectoryData(state)
        console.log('  - Trajectory data from messages:', trajectoryData)

        let trajectory = null
        let timeTrajectory = null

        if (trajectoryData && trajectoryData.length > 1) {
            trajectory = trajectoryData
            timeTrajectory = trajectoryData.map(d => d.time)
            console.log('  - Using trajectory data from messages')
        } else if (state.currentTrajectory && state.currentTrajectory.length > 1) {
            trajectory = state.currentTrajectory
            timeTrajectory = state.timeTrajectory
            console.log('  - Using state.currentTrajectory')
        } else {
            console.log('  - No valid trajectory data found')
            return null
        }

        console.log('  - Final trajectory length:', trajectory.length)
        console.log('  - First point:', trajectory[0])
        console.log('  - Second point:', trajectory[1])

        let totalDistance = 0
        for (let i = 1; i < trajectory.length; i++) {
            const p1 = trajectory[i - 1]
            const p2 = trajectory[i]
            const distance = this.calculateDistance(p1.latitude, p1.longitude, p2.latitude, p2.longitude)
            console.log(`  - Distance ${i}:`, distance, 'from', p1, 'to', p2)
            totalDistance += distance
        }

        console.log('  - Total distance:', totalDistance)

        const duration = timeTrajectory && timeTrajectory.length > 1
            ? (timeTrajectory[timeTrajectory.length - 1] - timeTrajectory[0]) / 1000
            : 0

        return {
            totalDistance,
            duration,
            waypoints: trajectory.length,
            distanceUnit: 'meters',
            durationUnit: 'seconds'
        }
    }
}
