// Worker.js
// import MavlinkParser from 'mavlinkParser'
const mavparser = require('./mavlinkParser')
const DataflashParser = require('./JsDataflashParser/parser').default
const DjiParser = require('./djiParser').default

let parser
self.addEventListener('message', async function (event) {
    try {
        if (event.data === null) {
            console.log('got bad file message!')
            self.postMessage({ error: 'Invalid file data' })
        } else if (event.data.action === 'parse') {
            const data = event.data.file
            if (event.data.isTlog) {
                parser = new mavparser.MavlinkParser()
                parser.processData(data)
            } else if (event.data.isDji) {
                parser = new DjiParser()
                await parser.processData(data)
            } else {
                parser = new DataflashParser(true)
                parser.processData(data, ['CMD', 'MSG', 'FILE', 'MODE', 'AHR2', 'ATT', 'GPS', 'POS',
                    'XKQ1', 'XKQ', 'NKQ1', 'NKQ2', 'XKQ2', 'PARM', 'MSG', 'STAT', 'EV', 'XKF4', 'FNCE'])
            }

        } else if (event.data.action === 'loadType') {
            if (!parser) {
                console.log('parser not ready')
                self.postMessage({ error: 'Parser not ready' })
                return
            }
            parser.loadType(event.data.type.split('[')[0])
        } else if (event.data.action === 'trimFile') {
            if (!parser) {
                console.log('parser not ready')
                self.postMessage({ error: 'Parser not ready' })
                return
            }
            parser.trimFile(event.data.time)
        }
    } catch (error) {
        console.error('Worker error:', error)
        self.postMessage({ error: error.message || 'Unknown parsing error' })
    }
})
