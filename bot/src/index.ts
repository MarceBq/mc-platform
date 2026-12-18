import { crearBot } from './bot.js'
import { conectarChat } from './chat.js'

const bot = crearBot({
  host: process.env.MC_HOST ?? 'localhost',
  port: Number(process.env.MC_PORT ?? 25565),
  username: process.env.BOT_NAME ?? 'Agente01',
})

bot.once('spawn', () => console.log(`[${bot.username}] Entré al mundo`))

conectarChat(bot)