/**
 * OpenAI Integration Test
 * Simple test to verify OpenAI API connection
 */

import OpenAIService from '../services/OpenAIService.js'

async function testOpenAIConnection () {
    console.log('🤖 Testing OpenAI API Connection...')

    const openaiService = new OpenAIService()

    try {
        // Test basic connection
        const connectionTest = await openaiService.testConnection()
        console.log('✅ Connection Test:', connectionTest)

        if (connectionTest.success) {
            // Test a simple query
            const testResponse = await openaiService.generateResponse(
                'Hello! Can you confirm you are working?',
                { logType: 'test', file: 'test.bin' },
                { test: 'This is a test flight data analysis' }
            )

            console.log('✅ AI Response Test:', testResponse.text)
            console.log('🎉 OpenAI integration is working perfectly!')

            return true
        } else {
            console.error('❌ Connection failed:', connectionTest.message)
            return false
        }
    } catch (error) {
        console.error('❌ OpenAI Test Error:', error)
        return false
    }
}

// Export for use in browser console
if (typeof window !== 'undefined') {
    window.testOpenAI = testOpenAIConnection
}

export default testOpenAIConnection
