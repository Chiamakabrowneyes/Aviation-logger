<template>
    <div>
        <li  v-if="file==null && !sampleLoaded" >
            <a @click="onLoadSample('sample')" class="section"><i class="fas fa-play"></i>  Open Sample </a>
        </li>
        <li v-if="url">
            <a @click="share" class="section"><i class="fas fa-share-alt"></i> {{ shared ? 'Copied to clipboard!' :
                'Share link'}}</a>
        </li>
        <li v-if="url">
            <a :href="'/uploaded/' + url" class="section" target="_blank"><i class="fas fa-download"></i> Download</a>
        </li>
        <div @click="browse" @dragover.prevent @drop="onDrop" id="drop_zone"
        v-if="file==null && uploadpercentage===-1  && !sampleLoaded">
            <p>Drop *.tlog or *.bin file here or click to browse</p>
            <input @change="onChange" id="choosefile" style="opacity: 0;" type="file">
        </div>
        <!--<b-form-checkbox @change="uploadFile()" class="uploadCheckbox" v-if="file!=null && !uploadStarted"> Upload
        </b-form-checkbox>-->
        <VProgress v-bind:complete="transferMessage"
                   v-bind:percent="uploadpercentage"
                   v-if="uploadpercentage > -1">
        </VProgress>
        <VProgress v-bind:complete="state.processStatus"
                   v-bind:percent="state.processPercentage"
                   v-if="state.processPercentage > -1"
        ></VProgress>
    </div>
</template>
<script>
import VProgress from './SideBarFileManagerProgressBar.vue'
import Worker from '../tools/parsers/parser.worker.js'
import { store } from './Globals'

import { MAVLink20Processor as MAVLink } from '../libs/mavlink'

const worker = new Worker()

export default {
    name: 'Dropzone',
    data: function () {
        return {
            // eslint-disable-next-line no-undef
            mavlinkParser: new MAVLink(),
            uploadpercentage: -1,
            sampleLoaded: false,
            shared: false,
            url: null,
            transferMessage: '',
            state: store,
            file: null,
            uploadStarted: false,
            parsingCompleted: false
        }
    },
    created () {
        this.$eventHub.$on('loadType', this.loadType)
        this.$eventHub.$on('trimFile', this.trimFile)
    },
    beforeDestroy () {
        this.$eventHub.$off('open-sample')
    },
    methods: {
        trimFile () {
            worker.postMessage({ action: 'trimFile', time: this.state.timeRange })
        },
        onLoadSample (file) {
            console.log('Starting to load sample file:', file)
            let url
            if (file === 'sample') {
                this.state.file = 'sample'
                url = require('../assets/vtol.tlog').default
                this.state.logType = 'tlog'
            } else {
                url = file
                // Set the file name for display purposes
                const urlParts = url.split('/')
                this.state.file = urlParts[urlParts.length - 1]
            }

            // Initialize progress tracking (same as regular file upload)
            this.state.processStatus = 'Loading sample data...'
            this.state.processPercentage = 0
            this.parsingCompleted = false

            // Set up timeout for parsing (same as regular file upload)
            this.parsingTimeout = setTimeout(() => {
                if (this.state.processPercentage < 100) {
                    this.state.processStatus = 'Sample parsing timeout - file may be too large or corrupted'
                    console.warn('Sample file parsing timed out after 60 seconds')
                }
            }, 60000) // 60 second timeout

            // Set up a shorter fallback completion timeout for sample data
            this.fallbackTimeout = setTimeout(() => {
                if (!this.parsingCompleted && this.state.processPercentage > 0) {
                    console.log('Fallback completion triggered for sample - forcing completion')
                    this.parsingCompleted = true
                    this.state.processStatus = 'Processing complete!'
                    this.state.processPercentage = 100
                    clearTimeout(this.parsingTimeout)
                    // Clear the main loader overlay aggressively
                    this.state.mapLoading = false
                    this.state.plotLoading = false
                    console.log('Fallback: Cleared mapLoading and plotLoading flags for sample')
                    // Force clear again after a tiny delay to override any other components
                    setTimeout(() => {
                        this.state.mapLoading = false
                        this.state.plotLoading = false
                        console.log('Fallback: Force cleared mapLoading and plotLoading again')
                    }, 100)
                    setTimeout(() => {
                        this.state.processPercentage = -1
                        console.log('Fallback: Progress bar hidden for sample')
                    }, 2000)
                    this.$eventHub.$emit('messagesDoneLoading')
                }
            }, 3000) // 3 second fallback for sample data (much shorter)

            const oReq = new XMLHttpRequest()
            console.log(`loading file from ${url}`)

            // Set the log type based on file extension
            this.state.logType = url.indexOf('.tlog') > 0 ? 'tlog' : 'bin'
            if (url.indexOf('.txt') > 0) {
                this.state.logType = 'dji'
            }

            oReq.open('GET', url, true)
            oReq.responseType = 'arraybuffer'

            // Use arrow function to preserve 'this' context
            oReq.onload = (oEvent) => {
                console.log('Sample file download complete, starting parsing')
                const arrayBuffer = oReq.response

                this.transferMessage = 'Download Done'
                this.sampleLoaded = true

                // Update progress status
                this.state.processStatus = 'Parsing sample data...'
                this.state.processPercentage = 10 // Show some progress

                worker.postMessage({
                    action: 'parse',
                    file: arrayBuffer,
                    isTlog: (url.indexOf('.tlog') > 0),
                    isDji: (url.indexOf('.txt') > 0)
                })
            }
            oReq.addEventListener('progress', (e) => {
                if (e.lengthComputable) {
                    this.uploadpercentage = 100 * e.loaded / e.total
                }
            }
            , false)
            oReq.onerror = (error) => {
                alert('unable to fetch remote file, check CORS settings in the target server')
                console.log(error)
                // Clear timeouts on error
                clearTimeout(this.parsingTimeout)
                clearTimeout(this.fallbackTimeout)
                this.state.processStatus = 'Error loading sample file'
                this.state.processPercentage = -1
            }

            oReq.send()
        },
        onChange (ev) {
            const fileinput = document.getElementById('choosefile')
            this.process(fileinput.files[0])
        },
        onDrop (ev) {
            // Prevent default behavior (Prevent file from being opened)
            ev.preventDefault()
            if (ev.dataTransfer.items) {
                // Use DataTransferItemList interface to access the file(s)
                for (let i = 0; i < ev.dataTransfer.items.length; i++) {
                    // If dropped items aren't files, reject them
                    if (ev.dataTransfer.items[i].kind === 'file') {
                        const file = ev.dataTransfer.items[i].getAsFile()
                        this.process(file)
                    }
                }
            } else {
                // Use DataTransfer interface to access the file(s)
                for (let i = 0; i < ev.dataTransfer.files.length; i++) {
                    console.log('... file[' + i + '].name = ' + ev.dataTransfer.files[i].name)
                    console.log(ev.dataTransfer.files[i])
                }
            }
        },
        loadType: function (type) {
            worker.postMessage({
                action: 'loadType',
                type: type
            })
        },
        process: function (file) {
            console.log('Starting to process file:', file.name, 'Size:', file.size)
            this.state.file = file.name
            this.state.processStatus = 'Pre-processing...'
            this.state.processPercentage = 0
            this.file = file
            this.parsingCompleted = false

            // Set up timeout for parsing
            this.parsingTimeout = setTimeout(() => {
                if (this.state.processPercentage < 100) {
                    this.state.processStatus = 'Parsing timeout - file may be too large or corrupted'
                    console.warn('File parsing timed out after 60 seconds')
                }
            }, 60000) // 60 second timeout

            // Set up a shorter fallback completion timeout
            this.fallbackTimeout = setTimeout(() => {
                if (!this.parsingCompleted && this.state.processPercentage > 0) {
                    console.log('Fallback completion triggered - forcing completion')
                    this.parsingCompleted = true
                    this.state.processStatus = 'Processing complete!'
                    this.state.processPercentage = 100
                    clearTimeout(this.parsingTimeout)
                    // Clear the main loader overlay
                    this.state.mapLoading = false
                    this.state.plotLoading = false
                    console.log('Fallback: Cleared mapLoading and plotLoading flags')
                    setTimeout(() => {
                        this.state.processPercentage = -1
                        console.log('Fallback: Progress bar hidden')
                    }, 2000)
                    this.$eventHub.$emit('messagesDoneLoading')
                }
            }, 10000) // 10 second fallback

            const reader = new FileReader()
            reader.onload = function (e) {
                console.log('File read complete, sending to worker')
                const data = reader.result
                worker.postMessage({
                    action: 'parse',
                    file: data,
                    isTlog: (file.name.endsWith('tlog')),
                    isDji: (file.name.endsWith('txt'))
                })
            }
            reader.onerror = () => {
                this.state.processStatus = 'Error reading file'
                this.state.processPercentage = -1
                clearTimeout(this.parsingTimeout)
            }
            this.state.logType = file.name.endsWith('tlog') ? 'tlog' : 'bin'
            if (file.name.endsWith('.txt')) {
                this.state.logType = 'dji'
            }
            console.log('Starting to read file as ArrayBuffer')
            reader.readAsArrayBuffer(file)
        },
        uploadFile () {
            this.uploadStarted = true
            this.transferMessage = 'Upload Done!'
            this.uploadpercentage = 0
            const formData = new FormData()
            formData.append('file', this.file)

            const request = new XMLHttpRequest()
            request.onload = () => {
                if (request.status >= 200 && request.status < 400) {
                    this.uploadpercentage = 100
                    this.url = request.responseText
                } else {
                    alert('error! ' + request.status)
                    this.uploadpercentage = 100
                    this.transferMessage = 'Error Uploading'
                    console.log(request)
                }
            }
            request.upload.addEventListener('progress', (e) => {
                if (e.lengthComputable) {
                    this.uploadpercentage = 100 * e.loaded / e.total
                }
            }
            , false)
            request.open('POST', '/upload')
            request.send(formData)
        },
        fixData (message) {
            if (message.name === 'GLOBAL_POSITION_INT') {
                message.lat = message.lat / 10000000
                message.lon = message.lon / 10000000
                // eslint-disable-next-line
                message.relative_alt = message.relative_alt / 1000
            }
            return message
        },
        browse () {
            document.getElementById('choosefile').click()
        },
        share () {
            const el = document.createElement('textarea')
            el.value = window.location.host + '/#/v/' + this.url
            document.body.appendChild(el)
            el.select()
            document.execCommand('copy')
            document.body.removeChild(el)
            this.shared = true
        },
        downloadFileFromURL (url) {
            const a = document.createElement('a')
            document.body.appendChild(a)
            a.style = 'display: none'
            a.href = url
            a.download = this.state.file + '-trimmed.' + this.state.logType
            a.click()
            document.body.removeChild(a)
            window.URL.revokeObjectURL(url)
        }
    },
    mounted () {
        window.addEventListener('message', (event) => {
            if (event.data.type === 'arrayBuffer') {
                worker.postMessage({
                    action: 'parse',
                    file: event.data.data,
                    isTlog: false,
                    isDji: false
                })
            }
        })
        worker.onmessage = (event) => {
            console.log('Worker message received:', event.data)
            console.log('Current state - processPercentage:', this.state.processPercentage,
                'parsingCompleted:', this.parsingCompleted)
            if (event.data.error) {
                this.state.processStatus = `Error: ${event.data.error}`
                this.state.processPercentage = -1
                clearTimeout(this.parsingTimeout)
                clearTimeout(this.fallbackTimeout)
                console.error('Worker error:', event.data.error)
            } else if (event.data.percentage) {
                this.state.processPercentage = event.data.percentage
                this.state.processStatus = `Processing... ${event.data.percentage.toFixed(1)}%`
                console.log('Progress update:', event.data.percentage)
            } else if (event.data.availableMessages) {
                console.log('Available messages received:', Object.keys(event.data.availableMessages))
                this.$eventHub.$emit('messageTypes', event.data.availableMessages)
            } else if (event.data.metadata) {
                console.log('Metadata received:', event.data.metadata)
                this.state.metadata = event.data.metadata
            } else if (event.data.messages) {
                console.log('Messages received, keys:', Object.keys(event.data.messages))
                this.state.messages = event.data.messages
                this.$eventHub.$emit('messages')
                // Check if this is the final messages completion
                // For sample data, be more aggressive about completion
                const isSampleData = this.state.file === 'sample' || this.sampleLoaded
                const completionThreshold = isSampleData ? 10 : 90 // Lower threshold for sample data

                if (this.state.processPercentage > completionThreshold && !this.parsingCompleted) {
                    const dataType = isSampleData ? 'sample data' : 'regular file'
                    console.log(`Parsing completed via messages signal - triggering completion (${dataType})`)
                    this.parsingCompleted = true
                    this.state.processStatus = 'Processing complete!'
                    this.state.processPercentage = 100
                    clearTimeout(this.parsingTimeout)
                    clearTimeout(this.fallbackTimeout)
                    // Clear the main loader overlay aggressively
                    this.state.mapLoading = false
                    this.state.plotLoading = false
                    console.log('Cleared mapLoading and plotLoading flags')

                    // Force clear again after a tiny delay to override any other components
                    setTimeout(() => {
                        this.state.mapLoading = false
                        this.state.plotLoading = false
                        console.log('Force cleared mapLoading and plotLoading again')
                    }, 100)
                    setTimeout(() => {
                        this.state.processPercentage = -1 // Hide progress bar after showing completion
                        console.log('Progress bar hidden')
                    }, 2000)
                    this.$eventHub.$emit('messagesDoneLoading')
                }
            } else if (event.data.messagesDoneLoading) {
                console.log('messagesDoneLoading received - triggering completion')
                this.state.processStatus = 'Processing complete!'
                this.state.processPercentage = 100
                clearTimeout(this.parsingTimeout)
                clearTimeout(this.fallbackTimeout)
                this.parsingCompleted = true
                // Clear the main loader overlay aggressively
                this.state.mapLoading = false
                this.state.plotLoading = false
                console.log('Cleared mapLoading and plotLoading flags')

                // Force clear again after a tiny delay to override any other components
                setTimeout(() => {
                    this.state.mapLoading = false
                    this.state.plotLoading = false
                    console.log('Force cleared mapLoading and plotLoading again (messagesDoneLoading)')
                }, 100)
                // Force a small delay to ensure the progress bar shows completion
                setTimeout(() => {
                    this.state.processPercentage = -1 // Hide progress bar after showing completion
                    console.log('Progress bar hidden')
                }, 2000)
                this.$eventHub.$emit('messagesDoneLoading')
            } else if (event.data.messageType) {
                console.log('Message type received:', event.data.messageType)
                this.state.messages[event.data.messageType] = event.data.messageList
                this.$eventHub.$emit('messages')
            } else if (event.data.files) {
                console.log('Files received:', event.data.files)
                this.state.files = event.data.files
                this.$eventHub.$emit('messages')
            } else if (event.data.url) {
                this.downloadFileFromURL(event.data.url)
            } else {
                console.log('Unknown worker message type:', event.data)
            }
        }
        const url = document.location.search.split('?file=')[1]
        if (url) {
            this.onLoadSample(decodeURIComponent(url))
        }
    },
    components: {
        VProgress
    }
}
</script>
<style scoped>

    /* NAVBAR */

    #drop_zone {
        padding-top: 25px;
        padding-left: 10px;
        border: 2px dashed #434b52da;
        width: auto;
        height: 100px;
        margin: 20px;
        border-radius: 5px;
        cursor: default;
        background-color: rgba(0, 0, 0, 0);
    }

    #drop_zone:hover {
        background-color: #171e2450;
    }

    .uploadCheckbox {
        margin-left: 20px;
    }

</style>
