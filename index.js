const {
  default: makeWASocket,
  useMultiFileAuthState,
  fetchLatestWaWebVersion
} = require('@whiskeysockets/baileys')

const readline = require('readline')

function ask(question) {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
  })
  return new Promise(resolve => {
    rl.question(question, answer => {
      rl.close()
      resolve(answer.trim())
    })
  })
}

async function startBot() {
  const { state, saveCreds } =
    await useMultiFileAuthState('./session')

  let number = ''

  if (!state.creds.registered) {
    number = await ask(
      'WhatsApp number (country code, no +): '
    )
  }

  const { version, isLatest } =
    await fetchLatestWaWebVersion()

  console.log('WhatsApp Web version:', version)
  console.log('Latest:', isLatest)

  const sock = makeWASocket({
    auth: state,
    version
  })

  sock.ev.on('creds.update', saveCreds)

  sock.ev.on('connection.update', ({ connection, lastDisconnect }) => {
    if (connection === 'open') {
      console.log('GRADY-MD CONNECTED!')
    }

    if (connection === 'close') {
      console.log('Connection closed:',
        lastDisconnect?.error?.output?.statusCode)
    }
  })

  if (!state.creds.registered) {
    try {
      const code = await sock.requestPairingCode(number)
      console.log('Pairing code:', code)
    } catch (error) {
      console.log('Pairing failed:', error.message)
    }
  }
}

startBot().catch(console.error)
