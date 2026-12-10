export const SUITS = ['spade', 'heart', 'club', 'diamond'] as const
export type Suit = (typeof SUITS)[number]
export const suitNames = {
  spade: '黑桃',
  heart: '红桃',
  club: '梅花',
  diamond: '方块',
}
export const EFFECTS = [
  'plain',
  'gold',
  'growth',
  'echo',
  'fire',
  'star',
] as const
export type Effect = (typeof EFFECTS)[number]
export const effects = {
  plain: ['素牌', '计分时获得点数筹码'],
  gold: ['黄金', '计分时面值筹码翻倍'],
  growth: ['成长', '每次计分增加 5 筹码'],
  echo: ['回响', '额外触发一次自身筹码'],
  fire: ['烈焰', '每次触发增加 3 倍率'],
  star: ['星辰', '每次触发使最终倍率 ×1.4'],
} satisfies Record<Effect, [string, string]>

export interface Card {
  id: number
  rank: number
  suit: Suit
  effect: Effect
  bonus: number
}
export const rankName = (n: number) =>
  ({ 11: 'J', 12: 'Q', 13: 'K', 14: 'A' })[n] ?? String(n)
export const cardPoints = (rank: number) =>
  rank === 14 ? 11 : Math.min(rank, 10)
export const STARTING_CARDS: ReadonlyArray<readonly [number, Suit]> = [
  2, 3, 4, 5, 6, 7,
].flatMap((rank) =>
  (['spade', 'heart'] as const).map((suit) => [rank, suit] as const),
)
export const HANDS = {
  high: ['高牌', 5, 1],
  pair: ['对子', 10, 2],
  two: ['两对', 20, 2],
  three: ['三条', 30, 3],
  straight: ['顺子', 30, 4],
  flush: ['同花', 35, 4],
  full: ['葫芦', 40, 4],
  four: ['四条', 60, 7],
  sf: ['同花顺', 100, 8],
  five: ['五条', 115, 10],
} as const
export type Hand = keyof typeof HANDS

export const PARTNERS = [
  {
    name: '行脚商人',
    job: '沙海行商',
    tier: 1,
    rule: '招募价降低 25%，二星减 50%，仅取最高折扣。',
  },
  {
    name: '森林游侠',
    job: '绿林猎手',
    tier: 0,
    rule: '顺子或同花顺 +6 倍率，每战多换牌一次。',
  },
  {
    name: '占星女巫',
    job: '夜穹学者',
    tier: 1,
    rule: '每次点数 7 计分，倍率 ×1.5。',
  },
  { name: '吟游诗人', job: '铜铃乐师', tier: 0, rule: '每手 +3 倍率。' },
  {
    name: '矮人铁匠',
    job: '绯砧锻师',
    tier: 0,
    rule: '每次特殊牌计分，+25 筹码。',
  },
  {
    name: '银行家',
    job: '航港司账',
    tier: 1,
    rule: '每持有 5 金币，本手倍率 +1。',
  },
  { name: '流浪剑士', job: '边境游剑', tier: 0, rule: '对子或两对 +4 倍率。' },
  {
    name: '赏金猎人',
    job: '锁链追猎',
    tier: 0,
    rule: '一手取胜额外获得 3 金币。',
  },
  {
    name: '幻术师',
    job: '双面织影',
    tier: 1,
    rule: '首张计分牌额外触发一次。',
  },
  {
    name: '虚空旅者',
    job: '裂隙行者',
    tier: 2,
    rule: '末张计分牌额外触发两次。',
  },
  {
    name: '龙裔守财人',
    job: '黄金龙裔',
    tier: 2,
    rule: '每持有 10 金币，倍率 ×1.2，最多计 5 档。',
  },
  { name: '黎明圣骑士', job: '破晓盾卫', tier: 2, rule: '每手最终倍率 ×2。' },
] as const
export const TIER_NAMES = ['普通', '稀有', '传说']
export const PRICES = [5, 9, 15]
export const ODDS = [
  [65, 30, 5],
  [50, 40, 10],
  [35, 50, 15],
  [25, 50, 25],
  [15, 45, 40],
] as const
export interface Unit {
  kind: number
  stars: 1 | 2
  paid: number
}
export const potency = (unit: Unit) => (unit.stars === 2 ? 3 : 1)
export const ECONOMY = {
  start: 5,
  refresh: 2,
  interestCap: 5,
  roster: 5,
  upgrade: 4,
  remove: 0,
  minDeck: 6,
}
export const REGIONS = [
  {
    name: '黄金荒漠',
    en: 'The Gilded Expanse',
    roman: 'I',
    boss: '黄金暴君',
    title: '黑金城门的守卫者',
    law: '流沙税契',
    rule: '低于 5 点的计分牌不提供面值筹码。',
    lore: '驼铃穿过旧王道，沙海尽头的黑金城门仍有人守望。',
    sites: ['金沙镇', '白沙要塞', '琥珀酒馆', '绿洲营地', '黑金城堡'],
    targets: [110, 175, 270],
  },
  {
    name: '翡翠森林',
    en: 'The Emerald Weald',
    roman: 'II',
    boss: '荆棘女巫',
    title: '古林年轮的编织者',
    law: '轮生荆棘',
    rule: '连续使用相同牌型，最终倍率减半。',
    lore: '藤桥伸入古树的阴影，林中的女巫记得每一道脚印。',
    sites: ['翡翠村', '荆棘遗迹', '蕨叶酒馆', '落叶营地', '荆枝王庭'],
    targets: [275, 420, 680],
  },
  {
    name: '永冻之境',
    en: 'The Frostbound Reach',
    roman: 'III',
    boss: '冰霜之王',
    title: '冰河王座的继承者',
    law: '封霜敕令',
    rule: '每次补牌后冻结一张手牌。冻结牌可换，不能打出。',
    lore: '银蓝冰河托起废弃的拱桥，王座上的寒光从未熄灭。',
    sites: ['雪松镇', '冰封堡垒', '热泉酒馆', '松烟营地', '凛冬宫'],
    targets: [600, 950, 1400],
  },
  {
    name: '熔火帝国',
    en: 'The Cinder Imperium',
    roman: 'IV',
    boss: '灰烬巨龙',
    title: '熔岩军团的灰翼',
    law: '灼风掠夺',
    rule: '每次出牌后，额外弃置一张剩余手牌，再补满。',
    lore: '铁桥跨过奔流的熔岩，赤翼巨龙俯冲而下。',
    sites: ['赤铁城', '黑曜石要塞', '灰瓮酒馆', '岩脊营地', '绯烬皇城'],
    targets: [1250, 1850, 3000],
  },
  {
    name: '虚空王庭',
    en: 'The Astral Court',
    roman: 'V',
    boss: '命运之神',
    title: '无星王庭的执棋人',
    law: '命运复调',
    rule: '禁止连续打出相同牌型。若整手无可用牌型，自动解除一次封禁。',
    lore: '失重的群岛悬于夜色之上，最后一座桥通往无星的王庭。',
    sites: ['星落城', '月蚀圣殿', '暮钟酒馆', '紫雾营地', '无星王庭'],
    targets: [2600, 3900, 6000],
  },
] as const
export const NODE_TYPES = ['town', 'elite', 'tavern', 'camp', 'boss'] as const
export type NodeType = (typeof NODE_TYPES)[number]
export const nodeNames: Record<NodeType, string> = {
  town: '城镇',
  elite: '精英城镇',
  tavern: '酒馆',
  camp: '营地',
  boss: 'Boss 城堡',
}
export const nodeInfo: Record<NodeType, string> = {
  town: '打出牌型，累积得分，赢取旅费。',
  elite: '更高的目标分数，也有更丰厚的战利品。',
  tavern: '招募常驻伙伴，刷新货架或出售伙伴。',
  camp: '支付金币强化或移除一张牌，本次限一次。',
  boss: '击败地区领主，挑选三张牌组成的战利卡包。',
}
export interface MapNode {
  type: NodeType
  x: number
  y: number
  to: number[]
}
export const NODES: MapNode[] = [
  { type: 'town', x: 22, y: 54, to: [2, 3] },
  { type: 'elite', x: 30, y: 78, to: [2, 3] },
  { type: 'tavern', x: 53, y: 36, to: [4] },
  { type: 'camp', x: 59, y: 67, to: [4] },
  { type: 'boss', x: 85, y: 30, to: [] },
]
export const REWARDS = { town: 4, elite: 7, boss: 10 }
export const packNames = {
  pair: '双生契约',
  run: '旅人序曲',
  realm: '领主秘典',
} as const
export const REGION_EFFECTS = [
  'gold',
  'growth',
  'echo',
  'fire',
  'star',
] as const
