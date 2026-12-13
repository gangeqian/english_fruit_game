import type { StoryLevelConfig, StoryLevelId } from '../types'

/**
 * 8 个级别区域配置。每区至少 5 个主题一致的探索地点与动物图鉴池。
 * 奖励概率与保底见 logic/rewards.ts 集中配置。
 */
export const STORY_LEVELS: StoryLevelConfig[] = [
  {
    id: 'AA',
    name: '果园小镇',
    enName: 'Fruit Town',
    emoji: '🍎',
    color: '#ff8a65',
    description: '红苹果、黄香蕉，短短的句子里藏着小镇的日常',
    locations: [
      { id: 'aa_orchard', name: '苹果果园', en: 'Apple Orchard', emoji: '🍏' },
      { id: 'aa_market', name: '水果集市', en: 'Fruit Market', emoji: '🍊' },
      { id: 'aa_garden', name: '小镇花园', en: 'Town Garden', emoji: '🌷' },
      { id: 'aa_barn', name: '红顶谷仓', en: 'Red Barn', emoji: '🏠' },
      { id: 'aa_river', name: '甜甜小溪', en: 'Sweet Stream', emoji: '💧' },
    ],
    animals: [
      { id: 'a_bunny', name: '小兔', en: 'Bunny', emoji: '🐰', rarity: 'common' },
      { id: 'a_chick', name: '小鸡', en: 'Chick', emoji: '🐤', rarity: 'common' },
      { id: 'a_butterfly', name: '蝴蝶', en: 'Butterfly', emoji: '🦋', rarity: 'rare' },
      { id: 'a_ladybug', name: '瓢虫', en: 'Ladybug', emoji: '🐞', rarity: 'rare' },
    ],
  },
  {
    id: 'A',
    name: '动物森林',
    enName: 'Animal Forest',
    emoji: '🐰',
    color: '#7fb069',
    description: '小兔、大熊和聪明狐狸在林子里交朋友',
    locations: [
      { id: 'a_forest', name: '橡树林', en: 'Oak Woods', emoji: '🌳' },
      { id: 'a_cave', name: '熊的山洞', en: 'Bear Cave', emoji: '🕳️' },
      { id: 'a_lake', name: '森林湖', en: 'Forest Lake', emoji: '🏞️' },
      { id: 'a_meadow', name: '野花草地', en: 'Wild Meadow', emoji: '🌼' },
      { id: 'a_treehouse', name: '树屋', en: 'Tree House', emoji: '🛖' },
    ],
    animals: [
      { id: 'a_bear', name: '小熊', en: 'Bear', emoji: '🐻', rarity: 'common' },
      { id: 'a_fox', name: '狐狸', en: 'Fox', emoji: '🦊', rarity: 'rare' },
      { id: 'a_deer', name: '小鹿', en: 'Deer', emoji: '🦌', rarity: 'rare' },
      { id: 'a_owl', name: '猫头鹰', en: 'Owl', emoji: '🦉', rarity: 'epic' },
    ],
  },
  {
    id: 'B',
    name: '海洋王国',
    enName: 'Ocean World',
    emoji: '🐠',
    color: '#4aa3df',
    description: '小鱼、海龟和蓝鲸在蓝色海里游泳',
    locations: [
      { id: 'b_reef', name: '珊瑚礁', en: 'Coral Reef', emoji: '🪸' },
      { id: 'b_beach', name: '沙滩', en: 'Sandy Beach', emoji: '🏖️' },
      { id: 'b_ship', name: '沉船', en: 'Old Ship', emoji: '🚢' },
      { id: 'b_cave', name: '海底洞穴', en: 'Sea Cave', emoji: '🕳️' },
      { id: 'b_kelp', name: '海带森林', en: 'Kelp Forest', emoji: '🌿' },
    ],
    animals: [
      { id: 'a_fish', name: '小鱼', en: 'Fish', emoji: '🐟', rarity: 'common' },
      { id: 'a_turtle', name: '海龟', en: 'Turtle', emoji: '🐢', rarity: 'common' },
      { id: 'a_whale', name: '蓝鲸', en: 'Whale', emoji: '🐳', rarity: 'epic' },
      { id: 'a_octopus', name: '章鱼', en: 'Octopus', emoji: '🐙', rarity: 'rare' },
    ],
  },
  {
    id: 'C',
    name: '奇妙农场',
    enName: 'Magic Farm',
    emoji: '🐤',
    color: '#e0a92e',
    description: '小鸡、拖拉机和丰收节，农场里一天一个故事',
    locations: [
      { id: 'c_coop', name: '鸡舍', en: 'Chicken Coop', emoji: '🐔' },
      { id: 'c_field', name: '麦田', en: 'Wheat Field', emoji: '🌾' },
      { id: 'c_barn', name: '大谷仓', en: 'Big Barn', emoji: '🏚️' },
      { id: 'c_pond', name: '鸭子池塘', en: 'Duck Pond', emoji: '🦆' },
      { id: 'c_fair', name: '丰收集市', en: 'Harvest Fair', emoji: '🎡' },
    ],
    animals: [
      { id: 'a_duck', name: '鸭子', en: 'Duck', emoji: '🦆', rarity: 'common' },
      { id: 'a_horse', name: '小马', en: 'Horse', emoji: '🐴', rarity: 'rare' },
      { id: 'a_cow', name: '奶牛', en: 'Cow', emoji: '🐮', rarity: 'common' },
      { id: 'a_sheep', name: '绵羊', en: 'Sheep', emoji: '🐑', rarity: 'rare' },
    ],
  },
  {
    id: 'D',
    name: '恐龙山谷',
    enName: 'Dinosaur Valley',
    emoji: '🦕',
    color: '#6a9b5b',
    description: '恐龙蛋、脚印和山谷大冒险',
    locations: [
      { id: 'd_nest', name: '恐龙巢', en: 'Dino Nest', emoji: '🥚' },
      { id: 'd_volcano', name: '火山口', en: 'Volcano', emoji: '🌋' },
      { id: 'd_track', name: '脚印小径', en: 'Footprint Trail', emoji: '🐾' },
      { id: 'd_forest', name: '远古森林', en: 'Ancient Forest', emoji: '🌲' },
      { id: 'd_canyon', name: '大峡谷', en: 'Grand Canyon', emoji: '🏜️' },
    ],
    animals: [
      { id: 'a_dino', name: '小恐龙', en: 'Dinosaur', emoji: '🦖', rarity: 'rare' },
      { id: 'a_triceratops', name: '三角龙', en: 'Triceratops', emoji: '🦕', rarity: 'epic' },
      { id: 'a_pterosaur', name: '翼龙', en: 'Pterosaur', emoji: '🦅', rarity: 'epic' },
      { id: 'a_tortoise', name: '陆龟', en: 'Tortoise', emoji: '🐢', rarity: 'common' },
    ],
  },
  {
    id: 'E',
    name: '糖果王国',
    enName: 'Candy Kingdom',
    emoji: '🍬',
    color: '#e8799f',
    description: '糖果屋、巧克力河和会魔法的糖果钥匙',
    locations: [
      { id: 'e_house', name: '糖果屋', en: 'Candy House', emoji: '🍭' },
      { id: 'e_river', name: '巧克力河', en: 'Chocolate River', emoji: '🍫' },
      { id: 'e_castle', name: '饼干城堡', en: 'Cookie Castle', emoji: '🏰' },
      { id: 'e_forest', name: '棒棒糖林', en: 'Lollipop Woods', emoji: '🍬' },
      { id: 'e_palace', name: '甜点宫殿', en: 'Sweet Palace', emoji: '🧁' },
    ],
    animals: [
      { id: 'a_cat', name: '小猫', en: 'Cat', emoji: '🐱', rarity: 'common' },
      { id: 'a_mouse', name: '小老鼠', en: 'Mouse', emoji: '🐭', rarity: 'common' },
      { id: 'a_bee', name: '蜜蜂', en: 'Bee', emoji: '🐝', rarity: 'rare' },
      { id: 'a_unicorn', name: '独角兽', en: 'Unicorn', emoji: '🦄', rarity: 'legendary' },
    ],
  },
  {
    id: 'F',
    name: '太空探险',
    enName: 'Space Adventure',
    emoji: '🚀',
    color: '#6c63c2',
    description: '飞向太空、月球漫步，认识友好的外星人',
    locations: [
      { id: 'f_launch', name: '发射台', en: 'Launch Pad', emoji: '🚀' },
      { id: 'f_moon', name: '月球表面', en: 'Moon Surface', emoji: '🌕' },
      { id: 'f_station', name: '空间站', en: 'Space Station', emoji: '🛰️' },
      { id: 'f_planet', name: '彩虹星球', en: 'Rainbow Planet', emoji: '🪐' },
      { id: 'f_stars', name: '星星带', en: 'Star Belt', emoji: '⭐' },
    ],
    animals: [
      { id: 'a_alien', name: '小外星人', en: 'Alien', emoji: '👽', rarity: 'epic' },
      { id: 'a_rover', name: '月球车', en: 'Rover', emoji: '🛸', rarity: 'rare' },
      { id: 'a_comet', name: '小彗星', en: 'Comet', emoji: '☄️', rarity: 'rare' },
      { id: 'a_astronaut', name: '宇航员', en: 'Astronaut', emoji: '🧑‍🚀', rarity: 'legendary' },
    ],
  },
  {
    id: 'G',
    name: '童话城堡',
    enName: 'Fairy Castle',
    emoji: '🏰',
    color: '#b06fd6',
    description: '公主的花园、魔法钥匙和勇敢的骑士',
    locations: [
      { id: 'g_garden', name: '公主花园', en: "Princess' Garden", emoji: '🌹' },
      { id: 'g_tower', name: '高塔', en: 'Tall Tower', emoji: '🏯' },
      { id: 'g_hall', name: '宴会厅', en: 'Great Hall', emoji: '🏛️' },
      { id: 'g_library', name: '魔法书房', en: 'Magic Library', emoji: '📚' },
      { id: 'g_throne', name: '王座厅', en: 'Throne Room', emoji: '👑' },
    ],
    animals: [
      { id: 'a_knight', name: '小骑士', en: 'Knight', emoji: '🛡️', rarity: 'rare' },
      { id: 'a_dragon', name: '小龙', en: 'Dragon', emoji: '🐉', rarity: 'legendary' },
      { id: 'a_princess', name: '公主', en: 'Princess', emoji: '👸', rarity: 'epic' },
      { id: 'a_fairy', name: '小仙子', en: 'Fairy', emoji: '🧚', rarity: 'epic' },
    ],
  },
]

export const STORY_LEVEL_BY_ID: Record<StoryLevelId, StoryLevelConfig> = Object.fromEntries(
  STORY_LEVELS.map((l) => [l.id, l]),
) as Record<StoryLevelId, StoryLevelConfig>

/** 所有动物（跨级别）用于图鉴 */
export const ALL_STORY_ANIMALS = STORY_LEVELS.flatMap((l) =>
  l.animals.map((a) => ({ ...a, level: l.id })),
)
