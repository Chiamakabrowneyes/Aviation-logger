/* eslint-disable max-len */
/**
 * Chart Renderer Utility
 * Renders simple charts for the AI assistant
 */

export default class ChartRenderer {
    constructor () {
        this.charts = new Map()
    }

    /**
     * Render a chart on a canvas element
     */
    renderChart (canvasId, chartData) {
        const canvas = document.getElementById(canvasId)
        if (!canvas) {
            console.error(`Canvas element with id ${canvasId} not found`)
            return
        }

        const ctx = canvas.getContext('2d')
        const { width, height } = canvas.getBoundingClientRect()

        // Set canvas size
        canvas.width = width
        canvas.height = height

        // Clear canvas
        ctx.clearRect(0, 0, width, height)

        // Render based on chart type
        switch (chartData.type) {
        case 'line':
            this.renderLineChart(ctx, chartData, width, height)
            break
        case 'bar':
            this.renderBarChart(ctx, chartData, width, height)
            break
        default:
            this.renderLineChart(ctx, chartData, width, height)
        }
    }

    /**
     * Render a line chart
     */
    renderLineChart (ctx, chartData, width, height) {
        const { data, xAxis, yAxis, unit, title } = chartData

        if (!data || data.length === 0) {
            this.renderNoDataMessage(ctx, width, height)
            return
        }

        // Calculate margins
        const margin = { top: 30, right: 20, bottom: 40, left: 60 }
        const chartWidth = width - margin.left - margin.right
        const chartHeight = height - margin.top - margin.bottom

        // Find data ranges
        const xValues = data.map(d => d[xAxis])
        const yValues = data.map(d => d[yAxis])
        const xMin = Math.min(...xValues)
        const xMax = Math.max(...xValues)
        const yMin = Math.min(...yValues)
        const yMax = Math.max(...yValues)

        // Add some padding to y range
        const yRange = yMax - yMin
        const yMinPadded = yMin - yRange * 0.1
        const yMaxPadded = yMax + yRange * 0.1

        // Scale functions
        const xScale = (value) => margin.left + ((value - xMin) / (xMax - xMin)) * chartWidth
        const yScale = (value) => margin.top + chartHeight - ((value - yMinPadded) / (yMaxPadded - yMinPadded)) * chartHeight

        // Draw axes
        ctx.strokeStyle = '#333'
        ctx.lineWidth = 1
        ctx.beginPath()
        ctx.moveTo(margin.left, margin.top)
        ctx.lineTo(margin.left, margin.top + chartHeight)
        ctx.lineTo(margin.left + chartWidth, margin.top + chartHeight)
        ctx.stroke()

        // Draw grid lines
        ctx.strokeStyle = '#eee'
        ctx.lineWidth = 0.5
        for (let i = 0; i <= 5; i++) {
            const y = margin.top + (chartHeight / 5) * i
            ctx.beginPath()
            ctx.moveTo(margin.left, y)
            ctx.lineTo(margin.left + chartWidth, y)
            ctx.stroke()
        }

        // Draw line
        ctx.strokeStyle = '#667eea'
        ctx.lineWidth = 2
        ctx.beginPath()

        for (let i = 0; i < data.length; i++) {
            const x = xScale(data[i][xAxis])
            const y = yScale(data[i][yAxis])

            if (i === 0) {
                ctx.moveTo(x, y)
            } else {
                ctx.lineTo(x, y)
            }
        }
        ctx.stroke()

        // Draw data points
        ctx.fillStyle = '#667eea'
        for (let i = 0; i < data.length; i++) {
            const x = xScale(data[i][xAxis])
            const y = yScale(data[i][yAxis])

            ctx.beginPath()
            ctx.arc(x, y, 3, 0, 2 * Math.PI)
            ctx.fill()
        }

        // Draw title
        ctx.fillStyle = '#333'
        ctx.font = '14px Arial'
        ctx.textAlign = 'center'
        ctx.fillText(title || `${yAxis} over ${xAxis}`, width / 2, 20)

        // Draw y-axis label
        ctx.save()
        ctx.translate(15, height / 2)
        ctx.rotate(-Math.PI / 2)
        ctx.textAlign = 'center'
        ctx.fillText(`${yAxis} (${unit || ''})`, 0, 0)
        ctx.restore()

        // Draw x-axis label
        ctx.textAlign = 'center'
        ctx.fillText(`${xAxis}`, width / 2, height - 10)
    }

    /**
     * Render a bar chart
     */
    renderBarChart (ctx, chartData, width, height) {
        const { data, xAxis, yAxis, unit, title } = chartData

        if (!data || data.length === 0) {
            this.renderNoDataMessage(ctx, width, height)
            return
        }

        // Calculate margins
        const margin = { top: 30, right: 20, bottom: 40, left: 60 }
        const chartWidth = width - margin.left - margin.right
        const chartHeight = height - margin.top - margin.bottom

        // Find data ranges
        const yValues = data.map(d => d[yAxis])
        const yMin = Math.min(...yValues)
        const yMax = Math.max(...yValues)

        // Add some padding to y range
        const yRange = yMax - yMin
        const yMinPadded = Math.min(0, yMin - yRange * 0.1)
        const yMaxPadded = yMax + yRange * 0.1

        // Scale functions
        const barWidth = chartWidth / data.length * 0.8
        const yScale = (value) => margin.top + chartHeight - ((value - yMinPadded) / (yMaxPadded - yMinPadded)) * chartHeight

        // Draw axes
        ctx.strokeStyle = '#333'
        ctx.lineWidth = 1
        ctx.beginPath()
        ctx.moveTo(margin.left, margin.top)
        ctx.lineTo(margin.left, margin.top + chartHeight)
        ctx.lineTo(margin.left + chartWidth, margin.top + chartHeight)
        ctx.stroke()

        // Draw bars
        ctx.fillStyle = '#667eea'
        for (let i = 0; i < data.length; i++) {
            const x = margin.left + (chartWidth / data.length) * i + (chartWidth / data.length - barWidth) / 2
            const barHeight = chartHeight - (yScale(data[i][yAxis]) - margin.top)
            const y = yScale(data[i][yAxis])

            ctx.fillRect(x, y, barWidth, barHeight)
        }

        // Draw title
        ctx.fillStyle = '#333'
        ctx.font = '14px Arial'
        ctx.textAlign = 'center'
        ctx.fillText(title || `${yAxis} by ${xAxis}`, width / 2, 20)

        // Draw y-axis label
        ctx.save()
        ctx.translate(15, height / 2)
        ctx.rotate(-Math.PI / 2)
        ctx.textAlign = 'center'
        ctx.fillText(`${yAxis} (${unit || ''})`, 0, 0)
        ctx.restore()

        // Draw x-axis label
        ctx.textAlign = 'center'
        ctx.fillText(`${xAxis}`, width / 2, height - 10)
    }

    /**
     * Render no data message
     */
    renderNoDataMessage (ctx, width, height) {
        ctx.fillStyle = '#999'
        ctx.font = '16px Arial'
        ctx.textAlign = 'center'
        ctx.fillText('No data available', width / 2, height / 2)
    }

    /**
     * Clear a chart
     */
    clearChart (canvasId) {
        const canvas = document.getElementById(canvasId)
        if (canvas) {
            const ctx = canvas.getContext('2d')
            ctx.clearRect(0, 0, canvas.width, canvas.height)
        }
    }

    /**
     * Resize a chart
     */
    resizeChart (canvasId) {
        const canvas = document.getElementById(canvasId)
        if (canvas) {
            const { width, height } = canvas.getBoundingClientRect()
            canvas.width = width
            canvas.height = height
        }
    }
}
