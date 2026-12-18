import type { Bot } from 'mineflayer'
import { goals } from 'mineflayer-pathfinder'

export interface ResultadoMinado {
  bloque: string
  solicitados: number
  minados: number
  motivo: string | null // por qué se detuvo antes de tiempo (null si completó)
}

// HABILIDAD: minar N bloques de un tipo y recoger lo que suelten
export async function minar(bot: Bot, nombre: string, cantidad: number): Promise<ResultadoMinado> {
  const resultado = (minados: number, motivo: string | null): ResultadoMinado =>
    ({ bloque: nombre, solicitados: cantidad, minados, motivo })

  const tipo = bot.registry.blocksByName[nombre]
  if (!tipo) return resultado(0, `"${nombre}" no es un bloque valido`)

  type Pos = ReturnType<typeof bot.findBlocks>[number]

  // Un bloque que puede minar SIN moverse
  const alcanzableAhora = (p: Pos) => {
    const b = bot.blockAt(p)
    return !!b && bot.canDigBlock(b) && bot.canSeeBlock(b)
  }

  let minados = 0
  const descartados = new Set<string>() // posiciones a las que no pudo llegar

  while (minados < cantidad) {
    // 1. Elegir el bloque más conveniente
    const pos = bot.entity.position
    const costo = (p: Pos) =>
      alcanzableAhora(p) ? 0 : p.distanceTo(pos) + Math.max(0, p.y - pos.y - 3) * 5

    const objetivo = bot
      .findBlocks({ matching: tipo.id, maxDistance: 32, count: 64 })
      .filter((p) => !descartados.has(p.toString()))
      .sort((a, b) => costo(a) - costo(b))[0]
    if (!objetivo) return resultado(minados, 'No encontre mas bloques de ese tipo cerca')

    const bloque = bot.blockAt(objetivo)
    if (!bloque) {
      descartados.add(objetivo.toString())
      continue
    }

    // 2. Equipar la mejor herramienta y comprobar que sirve
    const herramienta = bot.pathfinder.bestHarvestTool(bloque)
    if (herramienta) await bot.equip(herramienta, 'hand')
    if (!bloque.canHarvest(bot.heldItem?.type ?? null)) {
      return resultado(minados, `Necesito una herramienta adecuada para ${nombre}`)
    }

    // 3. Acercarse SOLO si no lo alcanza desde donde está
    if (!alcanzableAhora(objetivo)) {
      try {
        await bot.pathfinder.goto(new goals.GoalLookAtBlock(objetivo, bot.world))
      } catch {
        descartados.add(objetivo.toString())
        continue
      }
    }

    // 4. Romperlo (comprobando que sigue ahí)
    const actual = bot.blockAt(objetivo)
    if (!actual || actual.type !== tipo.id) continue
    await bot.dig(actual)
    minados++

    // 5. Recoger: ir a donde CAYÓ el objeto
    await bot.waitForTicks(10)
    const soltado = Object.values(bot.entities)
      .filter((e) => e.name === 'item' && e.position.distanceTo(objetivo) < 6)
      .sort((a, b) => a.position.distanceTo(objetivo) - b.position.distanceTo(objetivo))[0]

    if (soltado) {
      const { x, y, z } = soltado.position
      try {
        await bot.pathfinder.goto(new goals.GoalNear(x, y, z, 1))
      } catch {
        // si no puede llegar, seguimos igual
      }
      await bot.waitForTicks(10)
    }
  }

  return resultado(minados, null)
}