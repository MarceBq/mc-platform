import type { Bot } from 'mineflayer'

export interface Entorno {
  posicion: { x: number; y: number; z: number }
  esDeDia: boolean
  vida: number
  hambre: number
  bloques: Record<string, {
    cantidad: number
    visibles: number
    masCercano: { x: number; y: number; z: number; distancia: number }
  }>
  entidades: { nombre: string; tipo: string; distancia: number }[]
}

const BLOQUES_UTILES = ['water', 'lava', 'chest', 'crafting_table', 'furnace']

function esInteresante(nombre: string): boolean {
  return nombre.endsWith('_log') || nombre.endsWith('_ore') || BLOQUES_UTILES.includes(nombre)
}

// HABILIDAD: percibir el entorno en un radio dado
export function percibirEntorno(bot: Bot, radio = 16): Entorno {
  const pos = bot.entity.position

  const posiciones = bot.findBlocks({
    matching: (bloque) => esInteresante(bloque.name),
    maxDistance: radio,
    count: 500,
  })

  const bloques: Entorno['bloques'] = {}
  for (const p of posiciones) {
    const bloque = bot.blockAt(p)
    if (!bloque) continue

    const distancia = Math.round(p.distanceTo(pos))
    const info = (bloques[bloque.name] ??= {
      cantidad: 0,
      visibles: 0,
      masCercano: { x: p.x, y: p.y, z: p.z, distancia },
    })

    info.cantidad++
    if (bot.canSeeBlock(bloque)) info.visibles++
    if (distancia < info.masCercano.distancia) {
      info.masCercano = { x: p.x, y: p.y, z: p.z, distancia }
    }
  }

  const entidades = Object.values(bot.entities)
    .filter((e) => e !== bot.entity && e.position.distanceTo(pos) <= radio)
    .map((e) => ({
      nombre: e.username ?? e.name ?? 'desconocido',
      tipo: e.type,
      distancia: Math.round(e.position.distanceTo(pos)),
    }))
    .sort((a, b) => a.distancia - b.distancia)

  return {
    posicion: { x: Math.round(pos.x), y: Math.round(pos.y), z: Math.round(pos.z) },
    esDeDia: bot.time.isDay,
    vida: Math.round(bot.health),
    hambre: bot.food,
    bloques,
    entidades,
  }
}