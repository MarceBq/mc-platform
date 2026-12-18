import type { Bot } from 'mineflayer'

export interface Inventario {
  items: { nombre: string; cantidad: number }[]
  enMano: string | null
  espaciosLibres: number
}

// HABILIDAD: revisar el inventario (sumando pilas del mismo tipo)
export function verInventario(bot: Bot): Inventario {
  const totales: Record<string, number> = {}
  for (const item of bot.inventory.items()) {
    totales[item.name] = (totales[item.name] ?? 0) + item.count
  }

  return {
    items: Object.entries(totales)
      .map(([nombre, cantidad]) => ({ nombre, cantidad }))
      .sort((a, b) => b.cantidad - a.cantidad),
    enMano: bot.heldItem?.name ?? null,
    espaciosLibres: bot.inventory.emptySlotCount(),
  }
}