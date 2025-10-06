<template>
    <div class="chat-assistant" :class="{ 'chat-open': isOpen }">
        <!-- Chat Toggle Button -->
        <div class="chat-toggle" @click="toggleChat">
            <i class="fas fa-robot"></i>
            <span class="chat-label">AI Assistant</span>
            <div v-if="unreadCount > 0" class="unread-badge">{{ unreadCount }}</div>
        </div>

        <!-- Chat Window -->
        <div class="chat-window" v-if="isOpen">
            <div class="chat-header">
                <h3><i class="fas fa-robot"></i> Flight Data AI Assistant</h3>
                <div class="header-actions">
                    <button @click="toggleApiKeyDialog" class="api-key-btn" :class="{ 'configured': aiConfigured }">
                        <i class="fas fa-key"></i>
                    </button>
                    <button @click="toggleChat" class="close-btn">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
            </div>

            <!-- Chat Messages -->
            <div class="chat-messages" ref="messagesContainer">
                <div v-for="message in messages" :key="message.id"
                     :class="['message', message.type]">
                    <div class="message-avatar">
                        <i :class="message.type === 'user' ? 'fas fa-user' : 'fas fa-robot'"></i>
                    </div>
                    <div class="message-content">
                        <div class="message-text" v-html="formatMessage(message.text)"></div>
                        <div class="message-time">{{ formatTime(message.timestamp) }}</div>
                        <div v-if="message.type === 'ai' && message.data" class="message-data">
                            <div v-if="message.data.charts" class="data-charts">
                                <div v-for="chart in message.data.charts" :key="chart.id" class="chart-preview">
                                    <canvas :ref="'chart-' + chart.id" :id="'chart-' + chart.id"></canvas>
                                </div>
                            </div>
                            <div v-if="message.data.summary" class="data-summary">
                                <h4>Summary</h4>
                                <p>{{ message.data.summary }}</p>
                            </div>
                        </div>
                    </div>
                </div>

                <!-- Typing Indicator -->
                <div v-if="isTyping" class="message ai">
                    <div class="message-avatar">
                        <i class="fas fa-robot"></i>
                    </div>
                    <div class="message-content">
                        <div class="typing-indicator">
                            <span></span>
                            <span></span>
                            <span></span>
                        </div>
                    </div>
                </div>
            </div>

            <!-- Chat Input -->
            <div class="chat-input">
                <div class="input-container">
                    <input
                        v-model="currentMessage"
                        @keypress.enter.exact="sendMessage"
                        @keypress.ctrl.enter="sendMessage"
                        placeholder="Ask about your flight data..."
                        :disabled="isTyping"
                        ref="messageInput"
                    />
                    <button @click="sendMessage" :disabled="!currentMessage.trim() || isTyping">
                        <i class="fas fa-paper-plane"></i>
                    </button>
                </div>

                <!-- Quick Actions -->
                <div class="quick-actions">
                    <button @click="askQuestion('What was the maximum altitude during this flight?')"
                            class="quick-btn">
                        Max Altitude
                    </button>
                    <button @click="askQuestion('Show me the flight path on the map')"
                            class="quick-btn">
                        Flight Path
                    </button>
                    <button @click="askQuestion('What were the main events during this flight?')"
                            class="quick-btn">
                        Flight Events
                    </button>
                    <button @click="askQuestion('Analyze the battery performance')"
                            class="quick-btn">
                        Battery Analysis
                    </button>
                    <button @click="askQuestion('Are there any anomalies in this flight?')"
                            class="quick-btn anomaly-btn">
                        🔍 Anomalies
                    </button>
                    <button @click="askQuestion('What safety concerns should I know about?')"
                            class="quick-btn safety-btn">
                        🚨 Safety Check
                    </button>
                </div>
            </div>
        </div>

        <!-- API Key Configuration Dialog -->
        <div v-if="showApiKeyDialog" class="api-key-dialog-overlay" @click="closeApiKeyDialog">
            <div class="api-key-dialog" @click.stop>
                <div class="dialog-header">
                    <h3><i class="fas fa-key"></i> OpenAI API Configuration</h3>
                    <button @click="closeApiKeyDialog" class="close-btn">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
                <div class="dialog-content">
                    <p>Enter your OpenAI API key to enable intelligent flight data analysis:</p>
                    <div class="input-group">
                        <input
                            v-model="apiKey"
                            type="password"
                            placeholder="sk-proj-..."
                            class="api-key-input"
                        />
                        <button @click="saveApiKey" :disabled="!apiKey.trim()" class="save-btn">
                            Save
                        </button>
                    </div>
                    <div v-if="connectionStatus" class="connection-status"
                         :class="connectionStatus.success ? 'success' : 'error'">
                        <i :class="connectionStatus.success ? 'fas fa-check-circle' : 'fas fa-exclamation-circle'"></i>
                        {{ connectionStatus.message }}
                    </div>
                    <div class="help-text">
                        <p><strong>How to get your API key:</strong></p>
                        <ol>
                            <li>Visit <a href="https://platform.openai.com/api-keys" target="_blank">
                                OpenAI Platform</a></li>
                            <li>Sign in or create an account</li>
                            <li>Create a new API key</li>
                            <li>Copy the key and paste it here</li>
                        </ol>
                        <p><em>Your API key is stored locally and never shared.</em></p>
                    </div>
                </div>
            </div>
        </div>
    </div>
</template>

<script>
import { store } from './Globals'
import AIResponseGenerator from '../utils/AIResponseGenerator.js'
import ChartRenderer from '../utils/ChartRenderer.js'
import LLMAnomalyDetector from '../utils/LLMAnomalyDetector.js'

export default {
    name: 'ChatAssistant',
    data () {
        return {
            isOpen: false,
            messages: [],
            currentMessage: '',
            isTyping: false,
            unreadCount: 0,
            messageId: 0,
            aiGenerator: null,
            chartRenderer: null,
            anomalyDetector: null,
            showApiKeyDialog: false,
            apiKey: '',
            connectionStatus: null,
            aiConfigured: false,
            lastAnomalyAnalysis: null
        }
    },
    mounted () {
        this.aiGenerator = new AIResponseGenerator()
        this.chartRenderer = new ChartRenderer()
        this.anomalyDetector = new LLMAnomalyDetector(this.aiGenerator.openaiService)

        // Check if API key is already configured
        this.checkApiKeyStatus()

        // Add welcome message
        this.addMessage('ai', 'Hello! I\'m your Flight Data AI Assistant. I can help you analyze your flight logs, ' +
            'answer questions about your data, and provide insights. What would you like to know about your flight?')

        // Listen for flight data changes
        this.$eventHub.$on('messagesDoneLoading', this.onFlightDataLoaded)
    },
    beforeDestroy () {
        this.$eventHub.$off('messagesDoneLoading')
    },
    methods: {
        toggleChat () {
            this.isOpen = !this.isOpen
            if (this.isOpen) {
                this.unreadCount = 0
                this.$nextTick(() => {
                    this.scrollToBottom()
                    this.$refs.messageInput?.focus()
                })
            }
        },

        async sendMessage () {
            if (!this.currentMessage.trim() || this.isTyping) return

            const userMessage = this.currentMessage.trim()
            this.addMessage('user', userMessage)
            this.currentMessage = ''

            this.isTyping = true
            this.scrollToBottom()

            try {
                const response = await this.processUserQuery(userMessage)
                this.addMessage('ai', response.text, response.data)
            } catch (error) {
                console.error('Error processing query:', error)
                this.addMessage('ai', 'Sorry, I encountered an error while processing your request. Please try again.')
            } finally {
                this.isTyping = false
                this.scrollToBottom()
            }
        },

        askQuestion (question) {
            this.currentMessage = question
            this.sendMessage()
        },

        addMessage (type, text, data = null) {
            const message = {
                id: ++this.messageId,
                type,
                text,
                data,
                timestamp: new Date()
            }

            this.messages.push(message)

            if (type === 'ai' && !this.isOpen) {
                this.unreadCount++
            }

            this.scrollToBottom()
        },

        async processUserQuery (query) {
            // Create a simple analysis object with just the query
            const analysis = {
                query: query,
                intent: 'question', // Default intent
                dataTypes: ['general'], // General analysis
                parameters: {},
                context: this.state,
                confidence: 1.0,
                results: {} // No pre-processed results
            }

            // Generate AI response with raw flight data
            const response = await this.aiGenerator.generateResponse(analysis, this.state)

            return response
        },

        formatMessage (text) {
            // Convert markdown-like formatting to HTML
            return text
                .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
                .replace(/\*(.*?)\*/g, '<em>$1</em>')
                .replace(/`(.*?)`/g, '<code>$1</code>')
                .replace(/\n/g, '<br>')
        },

        formatTime (timestamp) {
            return timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        },

        scrollToBottom () {
            this.$nextTick(() => {
                const container = this.$refs.messagesContainer
                if (container) {
                    container.scrollTop = container.scrollHeight
                }
            })
        },

        onFlightDataLoaded () {
            if (this.messages.length === 1) { // Only welcome message
                this.addMessage('ai', 'Great! I can see your flight data has been loaded. ' +
                    'I can now help you analyze it. Try asking questions like "What was the maximum altitude?" ' +
                    'or "Show me the flight path."')
            }
        },

        toggleApiKeyDialog () {
            this.showApiKeyDialog = !this.showApiKeyDialog
            if (this.showApiKeyDialog) {
                this.apiKey = localStorage.getItem('openai_api_key') || ''
                this.checkApiKeyStatus()
            }
        },

        closeApiKeyDialog () {
            this.showApiKeyDialog = false
            this.connectionStatus = null
        },

        async saveApiKey () {
            if (!this.apiKey.trim()) return

            this.aiGenerator.setApiKey(this.apiKey.trim())
            localStorage.setItem('openai_api_key', this.apiKey.trim())

            this.connectionStatus = { success: false, message: 'Testing connection...' }

            try {
                const result = await this.aiGenerator.testConnection()
                this.connectionStatus = result
                this.aiConfigured = result.success

                if (result.success) {
                    this.addMessage('ai', '🎉 OpenAI API connected successfully! ' +
                        'I can now provide intelligent analysis of your flight data.')
                }
            } catch (error) {
                this.connectionStatus = { success: false, message: `Connection failed: ${error.message}` }
                this.aiConfigured = false
            }
        },

        checkApiKeyStatus () {
            const savedKey = localStorage.getItem('openai_api_key')
            if (savedKey) {
                this.aiGenerator.setApiKey(savedKey)
                this.aiConfigured = this.aiGenerator.isConfigured()
            } else {
                // Use the configured API key from the config file
                this.aiConfigured = this.aiGenerator.isConfigured()
                if (this.aiConfigured) {
                    // Test the connection automatically
                    this.testConnectionSilently()
                }
            }
        },

        async testConnectionSilently () {
            try {
                const result = await this.aiGenerator.testConnection()
                this.aiConfigured = result.success
                if (result.success) {
                    console.log('🤖 OpenAI API connected successfully!')
                } else {
                    console.warn('⚠️ OpenAI API connection failed:', result.message)
                }
            } catch (error) {
                console.error('❌ OpenAI connection error:', error)
                this.aiConfigured = false
            }
        }
    },
    computed: {
        state () {
            return store
        }
    }
}
</script>

<style scoped>
.chat-assistant {
    position: fixed;
    bottom: 20px;
    right: 20px;
    z-index: 1000;
    font-family: 'Nunito Sans', sans-serif;
}

.chat-toggle {
    background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
    color: white;
    padding: 15px 20px;
    border-radius: 50px;
    cursor: pointer;
    display: flex;
    align-items: center;
    gap: 10px;
    box-shadow: 0 4px 15px rgba(0, 0, 0, 0.2);
    transition: all 0.3s ease;
    position: relative;
}

.chat-toggle:hover {
    transform: translateY(-2px);
    box-shadow: 0 6px 20px rgba(0, 0, 0, 0.3);
}

.chat-label {
    font-weight: 600;
    font-size: 14px;
}

.unread-badge {
    background: #ff4757;
    color: white;
    border-radius: 50%;
    width: 20px;
    height: 20px;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 12px;
    font-weight: bold;
    position: absolute;
    top: -5px;
    right: -5px;
}

.chat-window {
    position: absolute;
    bottom: 80px;
    right: 0;
    width: 400px;
    height: 600px;
    background: white;
    border-radius: 15px;
    box-shadow: 0 10px 30px rgba(0, 0, 0, 0.3);
    display: flex;
    flex-direction: column;
    overflow: hidden;
}

.chat-header {
    background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
    color: white;
    padding: 15px 20px;
    display: flex;
    justify-content: space-between;
    align-items: center;
}

.chat-header h3 {
    margin: 0;
    font-size: 16px;
    font-weight: 600;
}

.header-actions {
    display: flex;
    gap: 10px;
    align-items: center;
}

.api-key-btn {
    background: rgba(255, 255, 255, 0.2);
    border: none;
    color: white;
    cursor: pointer;
    font-size: 14px;
    padding: 8px;
    border-radius: 4px;
    transition: all 0.2s ease;
}

.api-key-btn:hover {
    background: rgba(255, 255, 255, 0.3);
}

.api-key-btn.configured {
    background: rgba(76, 175, 80, 0.8);
}

.close-btn {
    background: none;
    border: none;
    color: white;
    cursor: pointer;
    font-size: 18px;
    padding: 5px;
}

.chat-messages {
    flex: 1;
    overflow-y: auto;
    padding: 20px;
    background: #f8f9fa;
}

.message {
    display: flex;
    margin-bottom: 15px;
    align-items: flex-start;
}

.message.user {
    flex-direction: row-reverse;
}

.message-avatar {
    width: 35px;
    height: 35px;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    margin: 0 10px;
    flex-shrink: 0;
}

.message.user .message-avatar {
    background: #667eea;
    color: white;
}

.message.ai .message-avatar {
    background: #e9ecef;
    color: #495057;
}

.message-content {
    max-width: 80%;
    background: white;
    padding: 12px 15px;
    border-radius: 15px;
    box-shadow: 0 2px 5px rgba(0, 0, 0, 0.1);
}

.message.user .message-content {
    background: #667eea;
    color: white;
}

.message-text {
    margin-bottom: 5px;
    line-height: 1.4;
}

.message-time {
    font-size: 11px;
    opacity: 0.7;
    margin-top: 5px;
}

.message-data {
    margin-top: 10px;
    padding-top: 10px;
    border-top: 1px solid #e9ecef;
}

.data-charts {
    margin-bottom: 10px;
}

.chart-preview {
    width: 100%;
    height: 150px;
    margin-bottom: 10px;
    border: 1px solid #e9ecef;
    border-radius: 8px;
    overflow: hidden;
}

.data-summary h4 {
    margin: 0 0 5px 0;
    font-size: 14px;
    color: #495057;
}

.data-summary p {
    margin: 0;
    font-size: 13px;
    color: #6c757d;
}

.typing-indicator {
    display: flex;
    gap: 4px;
    padding: 10px 0;
}

.typing-indicator span {
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: #667eea;
    animation: typing 1.4s infinite ease-in-out;
}

.typing-indicator span:nth-child(2) {
    animation-delay: 0.2s;
}

.typing-indicator span:nth-child(3) {
    animation-delay: 0.4s;
}

@keyframes typing {
    0%, 60%, 100% {
        transform: translateY(0);
        opacity: 0.5;
    }
    30% {
        transform: translateY(-10px);
        opacity: 1;
    }
}

.chat-input {
    padding: 20px;
    background: white;
    border-top: 1px solid #e9ecef;
}

.input-container {
    display: flex;
    gap: 10px;
    margin-bottom: 15px;
}

.input-container input {
    flex: 1;
    padding: 12px 15px;
    border: 1px solid #e9ecef;
    border-radius: 25px;
    outline: none;
    font-size: 14px;
}

.input-container input:focus {
    border-color: #667eea;
    box-shadow: 0 0 0 2px rgba(102, 126, 234, 0.2);
}

.input-container button {
    background: #667eea;
    color: white;
    border: none;
    border-radius: 50%;
    width: 45px;
    height: 45px;
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
    transition: all 0.2s ease;
}

.input-container button:hover:not(:disabled) {
    background: #5a6fd8;
    transform: scale(1.05);
}

.input-container button:disabled {
    opacity: 0.5;
    cursor: not-allowed;
}

.quick-actions {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
}

.quick-btn {
    background: #f8f9fa;
    border: 1px solid #e9ecef;
    color: #495057;
    padding: 8px 12px;
    border-radius: 20px;
    font-size: 12px;
    cursor: pointer;
    transition: all 0.2s ease;
}

.quick-btn:hover {
    background: #e9ecef;
    border-color: #667eea;
    color: #667eea;
}

/* Anomaly Detection Button Styles */
.anomaly-btn {
    background: linear-gradient(45deg, #ff9800, #f57c00);
    color: white;
    border-color: #e65100;
}

.anomaly-btn:hover {
    background: linear-gradient(45deg, #f57c00, #e65100);
    border-color: #d84315;
    color: white;
}

.safety-btn {
    background: linear-gradient(45deg, #f44336, #d32f2f);
    color: white;
    border-color: #c62828;
}

.safety-btn:hover {
    background: linear-gradient(45deg, #d32f2f, #c62828);
    border-color: #b71c1c;
    color: white;
}

/* API Key Dialog Styles */
.api-key-dialog-overlay {
    position: fixed;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    background: rgba(0, 0, 0, 0.5);
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 2000;
}

.api-key-dialog {
    background: white;
    border-radius: 15px;
    width: 500px;
    max-width: 90vw;
    max-height: 80vh;
    overflow: hidden;
    box-shadow: 0 20px 40px rgba(0, 0, 0, 0.3);
}

.dialog-header {
    background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
    color: white;
    padding: 20px;
    display: flex;
    justify-content: space-between;
    align-items: center;
}

.dialog-header h3 {
    margin: 0;
    font-size: 18px;
    font-weight: 600;
}

.dialog-content {
    padding: 30px;
}

.dialog-content p {
    margin-bottom: 20px;
    color: #495057;
    line-height: 1.5;
}

.input-group {
    display: flex;
    gap: 10px;
    margin-bottom: 20px;
}

.api-key-input {
    flex: 1;
    padding: 12px 15px;
    border: 1px solid #e9ecef;
    border-radius: 8px;
    font-size: 14px;
    outline: none;
}

.api-key-input:focus {
    border-color: #667eea;
    box-shadow: 0 0 0 2px rgba(102, 126, 234, 0.2);
}

.save-btn {
    background: #667eea;
    color: white;
    border: none;
    padding: 12px 20px;
    border-radius: 8px;
    cursor: pointer;
    font-size: 14px;
    font-weight: 600;
    transition: all 0.2s ease;
}

.save-btn:hover:not(:disabled) {
    background: #5a6fd8;
    transform: translateY(-1px);
}

.save-btn:disabled {
    opacity: 0.5;
    cursor: not-allowed;
}

.connection-status {
    padding: 12px 15px;
    border-radius: 8px;
    margin-bottom: 20px;
    display: flex;
    align-items: center;
    gap: 10px;
    font-size: 14px;
}

.connection-status.success {
    background: #d4edda;
    color: #155724;
    border: 1px solid #c3e6cb;
}

.connection-status.error {
    background: #f8d7da;
    color: #721c24;
    border: 1px solid #f5c6cb;
}

.help-text {
    background: #f8f9fa;
    padding: 20px;
    border-radius: 8px;
    border-left: 4px solid #667eea;
}

.help-text p {
    margin-bottom: 10px;
    font-size: 14px;
}

.help-text ol {
    margin: 10px 0;
    padding-left: 20px;
}

.help-text li {
    margin-bottom: 5px;
    font-size: 14px;
    color: #495057;
}

.help-text a {
    color: #667eea;
    text-decoration: none;
}

.help-text a:hover {
    text-decoration: underline;
}

.help-text em {
    font-size: 12px;
    color: #6c757d;
}

/* Responsive design */
@media (max-width: 768px) {
    .chat-window {
        width: 350px;
        height: 500px;
    }

    .chat-assistant {
        bottom: 10px;
        right: 10px;
    }
}

@media (max-width: 480px) {
    .chat-window {
        width: calc(100vw - 20px);
        height: calc(100vh - 100px);
        bottom: 10px;
        right: 10px;
        left: 10px;
    }
}
</style>
