import type { Bot } from 'mineflayer'
import { goals } from 'mineflayer-pathfinder'

// HABILIDAD: caminar hasta unas coordenadas (a 1 bloque de distancia)
export async function irA(bot: Bot, x: number, y: number, z: number): Promise<void> {
  await bot.pathfinder.goto(new goals.GoalNear(x, y, z, 1))
}