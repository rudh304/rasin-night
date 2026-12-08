// نقر البطاقة في ثلاثي الأبعاد: إن كانت قريبة من القارئ أو الباب تُفتح الأسئلة مباشرة، مهما كان «الأقرب» دليلًا مجاورًا.
// وإلا تمشي إلى القارئ ثم تُفتح عند الوصول.
export const CARD_REACH = 2.5

export function cardTap(pos: readonly [number, number, ...number[]], hot: readonly { id: string; at: readonly [number, number, number] }[], reach = CARD_REACH): 'open' | 'walk' {
  const d = Math.min(...hot.filter(h => h.id === 'reader' || h.id === 'door').map(h => Math.hypot(h.at[0] - pos[0], h.at[2] - pos[1])))
  return d < reach ? 'open' : 'walk'
}
