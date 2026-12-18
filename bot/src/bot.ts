import { createBot, type Bot } from 'mineflayer'
import { pathfinder, Movements } from 'mineflayer-pathfinder'

export interface ConfigBot {
  host: string
  port: number
  username: string
}

// Crea un bot con pathfinding y guardrails de movimiento
export function crearBot(config: ConfigBot): Bot {
  const bot = createBot({
    host: config.host,
    port: config.port,
    username: config.username,
    auth: 'offline',
    version: '26.1',
  })

  bot.loadPlugin(pathfinder)

  bot.once('spawn', () => {
    // Guardrails: qué puede y qué no puede hacer al moverse
    const movimientos = new Movements(bot)
    movimientos.canDig = false          // no rompe bloques para abrirse paso
    movimientos.allow1by1towers = false // no construye pilares para subir
    movimientos.scafoldingBlocks = []   // no usa bloques para puentes ni escalones
    bot.pathfinder.setMovements(movimientos)
  })

  bot.on('kicked', (reason) => console.log(`[${config.username}] Expulsado:`, reason))
  bot.on('error', (err) => console.error(`[${config.username}] Error:`, err))
  bot.on('end', () => console.log(`[${config.username}] Desconectado`))

  return bot
}