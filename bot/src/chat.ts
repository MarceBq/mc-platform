import type { Bot } from 'mineflayer'
import { irA } from './skills/movimiento.js'
import { percibirEntorno } from './skills/percepcion.js'
import { verInventario } from './skills/inventario.js'
import { minar } from './skills/minado.js'

const AYUDA = 'Comandos: hola, posicion, mira, inventario, ven, ir <x> <y> <z>, mina <bloque> <n>, para'

// Interfaz de chat: traduce mensajes del juego a llamadas a las habilidades
export function conectarChat(bot: Bot): void {
  bot.once('spawn', () => {
    bot.chat(`Hola! Soy ${bot.username}. ${AYUDA}`.slice(0, 250))
  })

  bot.on('chat', async (username, message) => {
    if (username === bot.username) return
    console.log(`[chat] <${username}> ${message}`)

    const [comando, ...args] = message.trim().toLowerCase().split(/\s+/)

    try {
      switch (comando) {
        case 'hola':
          bot.chat(`Hola, ${username}!`)
          break

        case 'ayuda':
          bot.chat(AYUDA)
          break

        case 'posicion': {
          const p = bot.entity.position
          bot.chat(`Estoy en x=${Math.round(p.x)}, y=${Math.round(p.y)}, z=${Math.round(p.z)}`)
          break
        }

        case 'ven': {
          const jugador = bot.players[username]?.entity
          if (!jugador) {
            bot.chat('No te veo, estas muy lejos')
            break
          }
          const { x, y, z } = jugador.position
          bot.chat('Voy!')
          await irA(bot, x, y, z)
          bot.chat('Llegue')
          break
        }

        case 'ir': {
          const [x, y, z] = args.map(Number)
          if (args.length !== 3 || [x, y, z].some(Number.isNaN)) {
            bot.chat('Uso: ir <x> <y> <z>')
            break
          }
          bot.chat(`Voy a ${x} ${y} ${z}`)
          await irA(bot, x, y, z)
          bot.chat('Llegue')
          break
        }

        case 'mira': {
          const e = percibirEntorno(bot)
          console.log('[percepcion]', JSON.stringify(e, null, 2))

          const bloquesTxt =
            Object.entries(e.bloques)
              .map(([nombre, i]) => `${nombre} x${i.cantidad} (${i.visibles} visibles, a ${i.masCercano.distancia}m)`)
              .join(', ') || 'nada especial'
          const entidadesTxt =
            e.entidades.slice(0, 5).map((x) => `${x.nombre} (${x.distancia}m)`).join(', ') || 'nadie'

          bot.chat(`${e.esDeDia ? 'Es de dia' : 'Es de noche'}. Vida ${e.vida}/20, hambre ${e.hambre}/20`)
          bot.chat(`Bloques: ${bloquesTxt}`.slice(0, 250))
          bot.chat(`Cerca: ${entidadesTxt}`.slice(0, 250))
          break
        }

        case 'inventario': {
          const inv = verInventario(bot)
          console.log('[inventario]', JSON.stringify(inv, null, 2))

          const itemsTxt = inv.items.map((i) => `${i.nombre} x${i.cantidad}`).join(', ') || 'vacio'
          bot.chat(`Llevo: ${itemsTxt}`.slice(0, 250))
          bot.chat(`En mano: ${inv.enMano ?? 'nada'}. Espacios libres: ${inv.espaciosLibres}`)
          break
        }

        case 'mina': {
          const [nombre, cantidadTxt] = args
          const cantidad = Number(cantidadTxt ?? 1)
          if (!nombre || Number.isNaN(cantidad) || cantidad < 1) {
            bot.chat('Uso: mina <bloque> <cantidad>  (ej: mina oak_log 5)')
            break
          }
          bot.chat(`Voy a minar ${cantidad} ${nombre}`)
          const r = await minar(bot, nombre, cantidad)
          console.log('[minado]', JSON.stringify(r, null, 2))
          bot.chat(`Mine ${r.minados}/${r.solicitados} ${r.bloque}${r.motivo ? `. ${r.motivo}` : ''}`)
          break
        }

        case 'para':
          bot.pathfinder.stop()
          bot.chat('Me detuve')
          break

        // Cualquier otro mensaje se ignora: el bot no responde a toda conversación
      }
    } catch (err) {
      bot.chat(`No pude hacerlo: ${(err as Error).message}`)
    }
  })
}