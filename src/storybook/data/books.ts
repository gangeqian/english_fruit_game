import type {
  SceneHotspot,
  StoryBook,
  StoryLevelId,
  StoryPage,
  StoryQuestion,
  StoryScene,
  StoryWord,
} from '../types'
import { computeMetrics, splitSentences } from '../logic/metrics'

/** 紧凑原始词条：[英文, 中文, 例句, 例句中文, 音标?] */
type RawWord = [string, string, string, string, string?]
/** 紧凑热区：[英文, 中文, 图形标识] */
type RawHotspot = [string, string, string]

interface RawBook {
  id: string
  title: string
  level: StoryLevelId
  storyText: string
  words: RawWord[]
  goals: [string, string]
  /** 一句故事里的句子 + 其中文翻译（用于句意理解题） */
  sentenceZh: [string, string]
  hotspots: RawHotspot[]
  /** 故事理解题：[题干, 选项, 正确下标, 解释] */
  storyQ: [string, string[], number, string]
  theme: string
  sky: [string, string]
  ground: string
  caption: string
}

const HOTSPOT_POS: [number, number][] = [
  [18, 38], [42, 30], [70, 38], [30, 68], [62, 66], [82, 62],
]

function makeHotspots(raw: RawHotspot[]): SceneHotspot[] {
  return raw.slice(0, 6).map((h, i) => ({
    id: `hs_${i}`,
    en: h[0],
    zh: h[1],
    glyph: h[2],
    x: HOTSPOT_POS[i][0],
    y: HOTSPOT_POS[i][1],
  }))
}

function makeWords(raw: RawWord[]): StoryWord[] {
  return raw.map((w) => ({ en: w[0], zh: w[1], example: w[2], exampleZh: w[3], ipa: w[4] }))
}

/** 从全局词池取 n 个与 correct 不同的干扰项（确定性、去重） */
function distractors(pool: string[], correct: string, n: number, seed: number): string[] {
  const unique = [...new Set(pool)].filter((x) => x !== correct)
  const out: string[] = []
  for (let i = 0; i < n && i < unique.length; i++) {
    out.push(unique[(seed * (n + 3) + i * 7) % unique.length])
  }
  // 极端情况下去重不足，用带序号的后备项补齐
  let k = 1
  while (out.length < n) {
    const fb = `${correct} ${k++}`
    if (!out.includes(fb)) out.push(fb)
  }
  return out
}

function shuffleOptions(correct: string, others: string[], seed: number): { options: string[]; answer: number } {
  const all = [correct, ...others]
  // 确定性旋转，避免正确答案总在第一个
  const shift = seed % all.length
  const options = [...all.slice(shift), ...all.slice(0, shift)]
  return { options, answer: options.indexOf(correct) }
}

// ===== 40 本原创绘本原始内容 =====
const RAW_BOOKS: RawBook[] = [
  // ---------- AA 果园小镇 ----------
  {
    id: 'aa_red_apple', title: 'The Red Apple', level: 'AA',
    storyText: 'Look at the apple. The apple is red. I like the red apple. Red apple, red apple. Yummy! Yummy!',
    words: [['apple', '苹果', 'I eat a red apple.', '我吃一个红苹果。', '/ˈæpl/'], ['red', '红色的', 'The apple is red.', '苹果是红色的。', '/red/'], ['yummy', '好吃的', 'Yummy! I like it.', '真好吃！我喜欢。', '/ˈjʌmi/']],
    goals: ['认识苹果和颜色 red', '用 I like... 表达喜欢'],
    sentenceZh: ['The apple is red.', '苹果是红色的。'],
    hotspots: [['apple', '苹果', 'apple'], ['red', '红色', 'color'], ['basket', '篮子', 'basket'], ['sun', '太阳', 'sun']],
    storyQ: ['故事里的苹果是什么颜色？', ['红色', '蓝色', '绿色', '黄色'], 0, '故事说 The apple is red，苹果是红色的。'],
    theme: 'town', sky: ['#fff1cf', '#ffd9a8'], ground: '#cfe8a8', caption: 'A red apple in the town',
  },
  {
    id: 'aa_yellow_banana', title: 'My Yellow Banana', level: 'AA',
    storyText: 'My banana is yellow. The banana is long. I eat the banana. It is sweet. I like my banana.',
    words: [['banana', '香蕉', 'My banana is yellow.', '我的香蕉是黄色的。', '/bəˈnænə/'], ['yellow', '黄色的', 'The sun is yellow.', '太阳是黄色的。', '/ˈjeləʊ/'], ['sweet', '甜的', 'The banana is sweet.', '香蕉是甜的。', '/swiːt/']],
    goals: ['认识 banana 与 yellow', '用 It is... 描述事物'],
    sentenceZh: ['My banana is yellow.', '我的香蕉是黄色的。'],
    hotspots: [['banana', '香蕉', 'banana'], ['yellow', '黄色', 'color'], ['sun', '太阳', 'sun'], ['plate', '盘子', 'plate']],
    storyQ: ['香蕉尝起来怎么样？', ['甜的', '酸的', '苦的', '辣的'], 0, '故事说 It is sweet，香蕉是甜的。'],
    theme: 'town', sky: ['#fff6d8', '#ffe6a0'], ground: '#d6ecb0', caption: 'A yellow banana',
  },
  {
    id: 'aa_big_orange', title: 'A Big Orange', level: 'AA',
    storyText: 'An orange is big. The orange is round. It is orange. I see an orange. I like it.',
    words: [['orange', '橙子', 'I see an orange.', '我看见一个橙子。', '/ˈɒrɪndʒ/'], ['big', '大的', 'The orange is big.', '橙子很大。', '/bɪɡ/'], ['round', '圆的', 'The ball is round.', '球是圆的。', '/raʊnd/']],
    goals: ['认识 orange 与形状 round', '用 I see... 表达看见'],
    sentenceZh: ['The orange is round.', '橙子是圆的。'],
    hotspots: [['orange', '橙子', 'orange'], ['round', '圆形', 'circle'], ['tree', '树', 'tree'], ['basket', '篮子', 'basket']],
    storyQ: ['橙子是什么形状？', ['圆的', '方的', '长的', '三角的'], 0, '故事说 The orange is round，橙子是圆的。'],
    theme: 'town', sky: ['#fff0d0', '#ffd39a'], ground: '#cde6a6', caption: 'A big round orange',
  },
  {
    id: 'aa_fruit_friends', title: 'Happy Fruit Friends', level: 'AA',
    storyText: 'Apple is my friend. Banana is my friend. Orange is my friend. We are happy. We play together.',
    words: [['friend', '朋友', 'You are my friend.', '你是我的朋友。', '/frend/'], ['happy', '快乐的', 'We are happy.', '我们很快乐。', '/ˈhæpi/'], ['play', '玩', 'We play together.', '我们一起玩。', '/pleɪ/']],
    goals: ['认识 friend 与 happy', '用 We are... 表达感受'],
    sentenceZh: ['We are happy.', '我们很快乐。'],
    hotspots: [['apple', '苹果朋友', 'apple'], ['banana', '香蕉朋友', 'banana'], ['orange', '橙子朋友', 'orange'], ['smile', '笑脸', 'smile']],
    storyQ: ['朋友们在一起感觉怎么样？', ['快乐', '生气', '难过', '害怕'], 0, '故事说 We are happy，大家很快乐。'],
    theme: 'town', sky: ['#ffeecc', '#ffd2a0'], ground: '#d2e8ac', caption: 'Happy fruit friends',
  },
  {
    id: 'aa_fruit_party', title: 'The Fruit Party', level: 'AA',
    storyText: 'Look at the fruit. Apple, banana, orange. We have a party. We are happy. Yummy fruit!',
    words: [['fruit', '水果', 'I like fruit.', '我喜欢水果。', '/fruːt/'], ['party', '聚会', 'We have a party.', '我们开聚会。', '/ˈpɑːti/'], ['look', '看', 'Look at the fruit.', '看这些水果。', '/lʊk/']],
    goals: ['认识 fruit 与 party', '用 Look at... 引起注意'],
    sentenceZh: ['We have a party.', '我们开一个聚会。'],
    hotspots: [['apple', '苹果', 'apple'], ['banana', '香蕉', 'banana'], ['orange', '橙子', 'orange'], ['balloon', '气球', 'balloon']],
    storyQ: ['水果们聚在一起做什么？', ['开聚会', '睡觉', '跑步', '游泳'], 0, '故事说 We have a party，他们开聚会。'],
    theme: 'town', sky: ['#fff0cc', '#ffd8a2'], ground: '#cfe6a8', caption: 'The fruit party',
  },

  // ---------- A 动物森林 ----------
  {
    id: 'a_little_rabbit', title: 'The Little Rabbit', level: 'A',
    storyText: 'The little rabbit is white. It has long ears. The rabbit sees a red apple. The rabbit is happy. It eats the apple. The bunny hops in the garden.',
    words: [['rabbit', '兔子', 'The rabbit is white.', '兔子是白色的。', '/ˈræbɪt/'], ['ear', '耳朵', 'It has long ears.', '它有长耳朵。', '/ɪə/'], ['garden', '花园', 'It hops in the garden.', '它在花园里跳。', '/ˈɡɑːdn/'], ['apple', '苹果', 'The rabbit sees an apple.', '兔子看见一个苹果。']],
    goals: ['认读 rabbit、ear、garden', '用 It has... 描述外形'],
    sentenceZh: ['The rabbit sees a red apple.', '兔子看见一个红苹果。'],
    hotspots: [['rabbit', '兔子', 'rabbit'], ['apple', '苹果', 'apple'], ['flower', '花', 'flower'], ['butterfly', '蝴蝶', 'butterfly']],
    storyQ: ['兔子看到了什么？', ['红苹果', '蓝汽车', '黄雨伞', '绿房子'], 0, '故事说 The rabbit sees a red apple。'],
    theme: 'forest', sky: ['#eaf7d9', '#cfebba'], ground: '#a9d489', caption: 'Rabbit in the garden',
  },
  {
    id: 'a_happy_bear', title: 'A Happy Bear', level: 'A',
    storyText: 'The big bear is happy. He lives in a cave. He finds sweet honey. He shares it with friends. The bear smiles all day. Everyone loves the bear.',
    words: [['bear', '熊', 'The bear is big.', '熊很大。', '/beə/'], ['cave', '山洞', 'He lives in a cave.', '他住在山洞里。', '/keɪv/'], ['honey', '蜂蜜', 'He finds sweet honey.', '他找到甜甜的蜂蜜。', '/ˈhʌni/'], ['share', '分享', 'He shares with friends.', '他和朋友分享。']],
    goals: ['认读 bear、cave、honey', '理解 share 分享的含义'],
    sentenceZh: ['He shares it with friends.', '他和朋友们分享蜂蜜。'],
    hotspots: [['bear', '熊', 'bear'], ['honey', '蜂蜜', 'honey'], ['cave', '山洞', 'cave'], ['friend', '朋友', 'friend']],
    storyQ: ['熊把蜂蜜怎么做了？', ['和朋友分享', '全部藏起来', '丢掉了', '卖掉了'], 0, '故事说 He shares it with friends。'],
    theme: 'forest', sky: ['#eaf6dd', '#c8e6b4'], ground: '#a6d184', caption: 'A happy bear',
  },
  {
    id: 'a_clever_fox', title: 'The Clever Fox', level: 'A',
    storyText: 'The clever fox is orange. He walks in the forest. He sees a little bird. The bird can fly away. The fox thinks very hard. He is a clever fox.',
    words: [['fox', '狐狸', 'The fox is clever.', '狐狸很聪明。', '/fɒks/'], ['clever', '聪明的', 'He is a clever fox.', '他是一只聪明的狐狸。', '/ˈklevə/'], ['bird', '鸟', 'He sees a little bird.', '他看见一只小鸟。', '/bɜːd/'], ['fly', '飞', 'The bird can fly.', '鸟会飞。']],
    goals: ['认读 fox、clever、bird', '用 can 表达能力'],
    sentenceZh: ['The bird can fly away.', '小鸟能飞走。'],
    hotspots: [['fox', '狐狸', 'fox'], ['bird', '小鸟', 'bird'], ['tree', '树', 'tree'], ['mushroom', '蘑菇', 'mushroom']],
    storyQ: ['小鸟能做什么？', ['飞走', '游泳', '开车', '跳舞'], 0, '故事说 The bird can fly away。'],
    theme: 'forest', sky: ['#e8f5da', '#cbe7b6'], ground: '#a4d082', caption: 'The clever fox',
  },
  {
    id: 'a_forest_friends', title: 'Friends in the Forest', level: 'A',
    storyText: 'The rabbit meets a bear. The bear has a friend. A fox comes to play. They play under the tree. All the friends are happy. The forest is their home.',
    words: [['meet', '遇见', 'The rabbit meets a bear.', '兔子遇见一只熊。', '/miːt/'], ['forest', '森林', 'The forest is their home.', '森林是他们的家。', '/ˈfɒrɪst/'], ['home', '家', 'This is my home.', '这是我的家。'], ['under', '在……下面', 'They play under the tree.', '他们在树下玩。']],
    goals: ['认读 forest、home、meet', '理解 under 位置关系'],
    sentenceZh: ['They play under the tree.', '他们在树下玩耍。'],
    hotspots: [['rabbit', '兔子', 'rabbit'], ['bear', '熊', 'bear'], ['fox', '狐狸', 'fox'], ['tree', '大树', 'tree']],
    storyQ: ['朋友们在哪里玩？', ['树下', '山顶', '水里', '云上'], 0, '故事说 They play under the tree。'],
    theme: 'forest', sky: ['#eaf7dd', '#cbe8b8'], ground: '#a8d486', caption: 'Friends in the forest',
  },
  {
    id: 'a_forest_party', title: 'The Forest Party', level: 'A',
    storyText: 'There is a party today. All the animals come. The bear brings some honey. The rabbit brings red apples. Everyone sings a happy song. The party is so much fun.',
    words: [['party', '聚会', 'There is a party.', '有一个聚会。', '/ˈpɑːti/'], ['animal', '动物', 'All the animals come.', '所有动物都来了。', '/ˈænɪml/'], ['bring', '带来', 'The bear brings honey.', '熊带来蜂蜜。', '/brɪŋ/'], ['song', '歌', 'They sing a song.', '他们唱一首歌。']],
    goals: ['认读 animal、bring、song', '用 There is... 描述场景'],
    sentenceZh: ['Everyone sings a happy song.', '大家唱一首快乐的歌。'],
    hotspots: [['bear', '熊', 'bear'], ['rabbit', '兔子', 'rabbit'], ['honey', '蜂蜜', 'honey'], ['apple', '苹果', 'apple']],
    storyQ: ['兔子带来了什么？', ['红苹果', '蜂蜜', '香蕉', '蛋糕'], 0, '故事说 The rabbit brings red apples。'],
    theme: 'forest', sky: ['#eaf6d8', '#c9e6b5'], ground: '#a7d384', caption: 'The forest party',
  },

  // ---------- B 海洋王国 ----------
  {
    id: 'b_little_fish', title: 'The Little Fish', level: 'B',
    storyText: 'The little fish is very small. It swims in the blue sea. It sees a big green turtle. "Hello, turtle!" says the little fish. The turtle smiles at the fish. They swim together all afternoon. The sea is their happy home. The fish is not afraid now.',
    words: [['fish', '鱼', 'The fish is small.', '鱼很小。', '/fɪʃ/'], ['sea', '大海', 'It swims in the sea.', '它在海里游。', '/siː/'], ['turtle', '海龟', 'It sees a turtle.', '它看见一只海龟。', '/ˈtɜːtl/'], ['afraid', '害怕的', 'The fish is not afraid.', '鱼不害怕。']],
    goals: ['认读 fish、sea、turtle', '用 says 引述简单对话'],
    sentenceZh: ['They swim together all afternoon.', '它们整个下午一起游泳。'],
    hotspots: [['fish', '小鱼', 'fish'], ['turtle', '海龟', 'turtle'], ['coral', '珊瑚', 'coral'], ['bubble', '泡泡', 'bubble']],
    storyQ: ['小鱼在海里遇见了谁？', ['海龟', '小鸟', '小狗', '小猫'], 0, '故事说它看见一只大海龟。'],
    theme: 'ocean', sky: ['#d8f2ff', '#a9dff5'], ground: '#7fc9c9', caption: 'Fish and turtle',
  },
  {
    id: 'b_hello_turtle', title: 'Hello, Sea Turtle', level: 'B',
    storyText: 'The sea turtle is very old. It swims slowly in the sea. A little fish says hello to it. The turtle says hello back. They look at the colorful coral reef. The reef is very beautiful today. I like this old turtle. We swim in the warm blue sea.',
    words: [['turtle', '海龟', 'The turtle is old.', '海龟很老。', '/ˈtɜːtl/'], ['slowly', '慢慢地', 'It swims slowly.', '它慢慢地游。', '/ˈsləʊli/'], ['reef', '珊瑚礁', 'They look at the reef.', '他们看珊瑚礁。', '/riːf/'], ['beautiful', '美丽的', 'The reef is beautiful.', '珊瑚礁很美。']],
    goals: ['认读 turtle、reef、beautiful', '用 slowly 描述动作'],
    sentenceZh: ['The reef is very beautiful today.', '今天珊瑚礁非常美丽。'],
    hotspots: [['turtle', '海龟', 'turtle'], ['fish', '小鱼', 'fish'], ['coral', '珊瑚', 'coral'], ['shell', '贝壳', 'shell']],
    storyQ: ['海龟游得快吗？', ['不快，很慢', '非常快', '飞起来', '不游泳'], 0, '故事说 It swims slowly，海龟游得慢。'],
    theme: 'ocean', sky: ['#d6f1ff', '#a6dcf4'], ground: '#7bc7c7', caption: 'Hello, sea turtle',
  },
  {
    id: 'b_blue_whale', title: 'The Blue Whale', level: 'B',
    storyText: 'The blue whale is very big. It is the biggest animal. It eats tiny little fish. It sings a deep, low song. The song travels through the water. All the sea animals listen. The whale is very gentle. I want to see a whale. The ocean is so wonderful.',
    words: [['whale', '鲸鱼', 'The whale is big.', '鲸鱼很大。', '/weɪl/'], ['biggest', '最大的', 'It is the biggest animal.', '它是最大的动物。', '/ˈbɪɡɪst/'], ['song', '歌声', 'It sings a song.', '它唱一首歌。'], ['gentle', '温柔的', 'The whale is gentle.', '鲸鱼很温柔。']],
    goals: ['认读 whale、biggest、gentle', '理解最高级 biggest'],
    sentenceZh: ['The song travels through the water.', '歌声在水中传播。'],
    hotspots: [['whale', '鲸鱼', 'whale'], ['fish', '小鱼', 'fish'], ['wave', '海浪', 'wave'], ['bubble', '泡泡', 'bubble']],
    storyQ: ['蓝鲸吃什么？', ['小鱼', '海草', '石头', '贝壳'], 0, '故事说 It eats tiny little fish。'],
    theme: 'ocean', sky: ['#d4f0ff', '#a3daf2'], ground: '#79c4c4', caption: 'The blue whale',
  },
  {
    id: 'b_under_the_sea', title: 'Under the Sea', level: 'B',
    storyText: 'Under the sea, the water is blue. Many little fish swim here. The coral is red and pink. A crab walks on the sand. The turtle eats green sea grass. Everything is quiet and calm. I love the world under the sea.',
    words: [['under', '在……下面', 'Under the sea.', '在海底。', '/ˈʌndə/'], ['crab', '螃蟹', 'The crab walks.', '螃蟹在走。', '/kræb/'], ['coral', '珊瑚', 'The coral is red.', '珊瑚是红色的。'], ['calm', '平静的', 'Everything is calm.', '一切很平静。']],
    goals: ['认读 crab、coral、calm', '用 under 描述位置'],
    sentenceZh: ['A crab walks on the sand.', '一只螃蟹在沙滩上走。'],
    hotspots: [['crab', '螃蟹', 'crab'], ['coral', '珊瑚', 'coral'], ['turtle', '海龟', 'turtle'], ['fish', '小鱼', 'fish']],
    storyQ: ['螃蟹在哪里走？', ['沙滩上', '树上', '云里', '屋顶'], 0, '故事说 A crab walks on the sand。'],
    theme: 'ocean', sky: ['#d8f2ff', '#a8def5'], ground: '#7ec8c8', caption: 'Under the sea',
  },
  {
    id: 'b_ocean_party', title: 'The Ocean Party', level: 'B',
    storyText: 'Today there is a big ocean party. All the sea animals come to play. The fish dance in the blue water. The turtle brings some green grass. The crab plays a little drum. Everyone sings a happy song together. The ocean party is so much fun.',
    words: [['ocean', '海洋', 'The ocean is big.', '海洋很大。', '/ˈəʊʃn/'], ['dance', '跳舞', 'The fish dance.', '鱼儿跳舞。', '/dɑːns/'], ['drum', '鼓', 'The crab plays a drum.', '螃蟹打鼓。'], ['together', '一起', 'They sing together.', '他们一起唱歌。']],
    goals: ['认读 ocean、dance、drum', '用 together 表达一起'],
    sentenceZh: ['The crab plays a little drum.', '螃蟹敲一面小鼓。'],
    hotspots: [['fish', '小鱼', 'fish'], ['turtle', '海龟', 'turtle'], ['crab', '螃蟹', 'crab'], ['drum', '小鼓', 'drum']],
    storyQ: ['谁在敲鼓？', ['螃蟹', '小鱼', '海龟', '鲸鱼'], 0, '故事说 The crab plays a little drum。'],
    theme: 'ocean', sky: ['#d6f1ff', '#a6ddf4'], ground: '#7bc7c7', caption: 'The ocean party',
  },

  // ---------- C 奇妙农场 ----------
  {
    id: 'c_little_chick', title: 'The Little Chick', level: 'C',
    storyText: 'The little chick is soft and yellow. It lives on a warm farm with its mother. One morning it sees a big wooden door. The curious chick walks slowly through the door. Outside, the warm sun is shining bright. The chick finds some yellow grains to eat. A friendly dog watches from near the fence. The chick is very happy today.',
    words: [['chick', '小鸡', 'The chick is yellow.', '小鸡是黄色的。', '/tʃɪk/'], ['curious', '好奇的', 'The chick is curious.', '小鸡很好奇。', '/ˈkjʊəriəs/'], ['grain', '谷粒', 'It finds grains.', '它找到谷粒。'], ['fence', '栅栏', 'The dog is near the fence.', '狗在栅栏附近。']],
    goals: ['认读 chick、curious、grain', '理解因果：出门→发现'],
    sentenceZh: ['The curious chick walks slowly through the door.', '好奇的小鸡慢慢走过那扇门。'],
    hotspots: [['chick', '小鸡', 'chick'], ['door', '木门', 'door'], ['sun', '太阳', 'sun'], ['dog', '小狗', 'dog']],
    storyQ: ['小鸡走出门后发现了什么？', ['可以吃的谷粒', '一辆汽车', '一本书', '一朵云'], 0, '故事说小鸡找到了谷粒吃。'],
    theme: 'farm', sky: ['#fff1c9', '#f3d98f'], ground: '#d8c187', caption: 'The little chick',
  },
  {
    id: 'c_farm_day', title: 'A Day on the Farm', level: 'C',
    storyText: 'The rooster wakes up the farm at dawn. The hens lay warm eggs in the barn. The cow eats green grass by the fence. The farmer milks the cow. The little chick follows its mother everywhere. In the afternoon, the tractor runs across the field. Everyone is busy on the farm today. The day ends with a beautiful sunset.',
    words: [['rooster', '公鸡', 'The rooster wakes up early.', '公鸡很早醒来。', '/ˈruːstə/'], ['hen', '母鸡', 'The hen lays eggs.', '母鸡下蛋。', '/hen/'], ['tractor', '拖拉机', 'The tractor runs.', '拖拉机在跑。'], ['sunset', '日落', 'The sunset is beautiful.', '日落很美。']],
    goals: ['认读农场动物词汇', '理解时间顺序 dawn→afternoon→sunset'],
    sentenceZh: ['The farmer milks the cow.', '农夫给奶牛挤奶。'],
    hotspots: [['cow', '奶牛', 'cow'], ['hen', '母鸡', 'hen'], ['tractor', '拖拉机', 'tractor'], ['barn', '谷仓', 'barn']],
    storyQ: ['谁在清晨叫醒农场？', ['公鸡', '奶牛', '小鸡', '拖拉机'], 0, '故事说 The rooster wakes up the farm。'],
    theme: 'farm', sky: ['#ffedc2', '#f2d488'], ground: '#d3bd85', caption: 'A day on the farm',
  },
  {
    id: 'c_red_tractor', title: 'The Red Tractor', level: 'C',
    storyText: 'The red tractor is very big and strong. It starts early in the morning. The driver sits high up in the seat. The tractor pulls a heavy cart of hay. It moves slowly across the golden field. The children wave at the tractor. The driver waves back with a smile. The tractor works hard all day long.',
    words: [['tractor', '拖拉机', 'The tractor is red.', '拖拉机是红色的。', '/ˈtræktə/'], ['driver', '司机', 'The driver sits high.', '司机坐得很高。', '/ˈdraɪvə/'], ['hay', '干草', 'A cart of hay.', '一车干草。'], ['wave', '挥手', 'The children wave.', '孩子们挥手。']],
    goals: ['认读 tractor、driver、hay', '用 wave at 描述动作对象'],
    sentenceZh: ['The tractor pulls a heavy cart of hay.', '拖拉机拉着一车沉重的干草。'],
    hotspots: [['tractor', '拖拉机', 'tractor'], ['driver', '司机', 'driver'], ['hay', '干草', 'hay'], ['field', '田地', 'field']],
    storyQ: ['拖拉机拉着什么？', ['一车干草', '一辆汽车', '一只羊', '一本书'], 0, '故事说拖拉机拉着一车干草。'],
    theme: 'farm', sky: ['#fff0c8', '#f4d992'], ground: '#d4bd83', caption: 'The red tractor',
  },
  {
    id: 'c_who_says_moo', title: 'Who Says Moo?', level: 'C',
    storyText: 'On the farm, someone says moo. The little chick hears the sound. It looks around the barn. The cow says moo again. The duck says quack by the pond. The sheep says baa near the fence. The chick does not know who says moo. Then the cow smiles and says moo again. All the animals laugh together.',
    words: [['moo', '哞（牛叫）', 'The cow says moo.', '牛哞哞叫。', '/muː/'], ['quack', '嘎（鸭叫）', 'The duck says quack.', '鸭子嘎嘎叫。'], ['sheep', '绵羊', 'The sheep says baa.', '绵羊咩咩叫。', '/ʃiːp/'], ['sound', '声音', 'It hears a sound.', '它听见一个声音。']],
    goals: ['辨认动物叫声 moo/quack/baa', '用 says 描述动物发声'],
    sentenceZh: ['The chick does not know who says moo.', '小鸡不知道是谁在哞哞叫。'],
    hotspots: [['cow', '奶牛', 'cow'], ['duck', '鸭子', 'duck'], ['sheep', '绵羊', 'sheep'], ['chick', '小鸡', 'chick']],
    storyQ: ['谁发出 moo 的叫声？', ['奶牛', '鸭子', '绵羊', '小鸡'], 0, '故事里奶牛说 moo。'],
    theme: 'farm', sky: ['#ffedc4', '#f1d487'], ground: '#d2bc82', caption: 'Who says moo?',
  },
  {
    id: 'c_harvest_festival', title: 'The Harvest Festival', level: 'C',
    storyText: 'Autumn comes to the farm. The leaves turn yellow and red. The farmer picks ripe apples from the trees. Children help collect the golden corn. There is a big harvest party in the village. Everyone brings something good to eat. The tables are full of cakes and fruit. Music and laughter fill the warm afternoon. The harvest festival is the best day of the year.',
    words: [['harvest', '丰收', 'The harvest is good.', '收成很好。', '/ˈhɑːvɪst/'], ['ripe', '成熟的', 'The apples are ripe.', '苹果成熟了。'], ['corn', '玉米', 'They collect corn.', '他们收玉米。'], ['festival', '节日', 'The festival is fun.', '节日很有趣。']],
    goals: ['认读 harvest、ripe、corn', '理解丰收节的意义'],
    sentenceZh: ['The tables are full of cakes and fruit.', '桌上摆满了蛋糕和水果。'],
    hotspots: [['apple', '苹果', 'apple'], ['corn', '玉米', 'corn'], ['cake', '蛋糕', 'cake'], ['leaf', '树叶', 'leaf']],
    storyQ: ['丰收节上桌子摆满了什么？', ['蛋糕和水果', '书本', '玩具', '衣服'], 0, '故事说桌子摆满蛋糕和水果。'],
    theme: 'farm', sky: ['#ffedc0', '#f0d082'], ground: '#cfb87e', caption: 'The harvest festival',
  },

  // ---------- D 恐龙山谷 ----------
  {
    id: 'd_dinosaur_egg', title: 'The Dinosaur Egg', level: 'D',
    storyText: 'Deep in the valley, a little dinosaur egg sits in the grass. The egg is warm under the afternoon sun. Inside, a baby dinosaur is waking up slowly. It taps the shell with its tiny nose. Crack, crack, the shell begins to break. Out comes a small green dinosaur. The baby looks around with curious eyes. It calls for its mother in a soft voice. A big dinosaur answers from behind the tall trees. The baby runs to meet its mother at last.',
    words: [['egg', '蛋', 'The egg is warm.', '蛋是温暖的。', '/eɡ/'], ['shell', '蛋壳', 'The shell breaks.', '蛋壳裂开了。'], ['baby', '宝宝', 'The baby calls mom.', '宝宝叫妈妈。'], ['valley', '山谷', 'In the valley.', '在山谷里。']],
    goals: ['认读 egg、shell、valley', '理解破壳而出的过程'],
    sentenceZh: ['The baby runs to meet its mother at last.', '小恐龙终于跑去见妈妈了。'],
    hotspots: [['egg', '恐龙蛋', 'egg'], ['baby', '小恐龙', 'dino'], ['tree', '大树', 'tree'], ['sun', '太阳', 'sun']],
    storyQ: ['蛋里是谁？', ['恐龙宝宝', '小鸡', '小猫', '小鸟'], 0, '故事说蛋里是一只恐龙宝宝。'],
    theme: 'valley', sky: ['#e6f0d8', '#bcd8a3'], ground: '#8fb172', caption: 'The dinosaur egg',
  },
  {
    id: 'd_where_is_mom', title: 'Where Is My Mom?', level: 'D',
    storyText: 'The baby dinosaur cannot find its mother anywhere. It walks past the river and the rocks. "Mom, where are you?" it calls loudly. A friendly bird hears the sad little voice. "Follow me," says the bird kindly. They walk together through the green forest. Behind a big rock, a mother dinosaur is waiting. The baby runs fast to give her a hug. "I was looking for you everywhere," it says. The mother smiles and holds the baby close.',
    words: [['mother', '妈妈', 'I love my mother.', '我爱妈妈。', '/ˈmʌðə/'], ['river', '河流', 'It walks past the river.', '它走过河边。'], ['forest', '森林', 'Through the forest.', '穿过森林。'], ['hug', '拥抱', 'It gives a hug.', '它给了一个拥抱。']],
    goals: ['认读 mother、river、hug', '理解寻找与团聚的情节'],
    sentenceZh: ['The baby runs fast to give her a hug.', '宝宝快跑过去给了妈妈一个拥抱。'],
    hotspots: [['baby', '小恐龙', 'dino'], ['bird', '小鸟', 'bird'], ['rock', '石头', 'rock'], ['tree', '树', 'tree']],
    storyQ: ['谁帮助小恐龙找到了妈妈？', ['小鸟', '小鱼', '小狗', '蝴蝶'], 0, '是一只友好的小鸟带路的。'],
    theme: 'valley', sky: ['#e4efd6', '#bad6a0'], ground: '#8caf70', caption: 'Where is my mom?',
  },
  {
    id: 'd_dino_race', title: 'Dino Race', level: 'D',
    storyText: 'All the young dinosaurs gather for a big race. The strongest dinosaur stands at the starting line. Everyone watches with great excitement. The race begins when the sun reaches the hill. Two dinosaurs run fast across the open field. A small dinosaur falls behind at first. But it does not give up. It runs faster and faster. At the finish line, everyone cheers loudly. The little dinosaur wins the race. The other dinosaurs smile and clap their hands.',
    words: [['race', '比赛', 'They run a race.', '他们赛跑。', '/reɪs/'], ['strongest', '最强壮的', 'The strongest one.', '最强壮的那个。'], ['cheer', '欢呼', 'Everyone cheers.', '大家欢呼。'], ['win', '赢', 'It wins the race.', '它赢了比赛。']],
    goals: ['认读 race、cheer、win', '理解坚持不放弃的主题'],
    sentenceZh: ['A small dinosaur falls behind at first.', '一只小恐龙一开始落在后面。'],
    hotspots: [['dino', '恐龙', 'dino'], ['sun', '太阳', 'sun'], ['hill', '小山', 'hill'], ['flag', '旗帜', 'flag']],
    storyQ: ['小恐龙一开始落后了吗？', ['是的，但它没放弃', '没有，它一直第一', '它睡着了', '它回家了'], 0, '故事说小恐龙先落后，但没有放弃。'],
    theme: 'valley', sky: ['#e8f0da', '#c0d9a6'], ground: '#92b476', caption: 'Dino race',
  },
  {
    id: 'd_footprints', title: 'Footprints in the Valley', level: 'D',
    storyText: 'Early in the morning, the valley is quiet and cool. The baby dinosaur sees strange footprints in the soft mud. They are very big and deep. "Who made these?" it wonders. It follows the footprints along the river. The tracks lead to a group of tall trees. There, a family of dinosaurs is eating leaves. The little one feels very surprised and happy. It has found new friends in the valley. Together they play until the sun goes down.',
    words: [['footprint', '脚印', 'A big footprint.', '一个大脚印。', '/ˈfʊtprɪnt/'], ['mud', '泥', 'In the soft mud.', '在软泥里。'], ['track', '踪迹', 'It follows the tracks.', '它跟着踪迹。'], ['surprised', '惊讶的', 'It feels surprised.', '它感到惊讶。']],
    goals: ['认读 footprint、mud、track', '理解沿着线索探索'],
    sentenceZh: ['It follows the footprints along the river.', '它沿着河边跟着脚印走。'],
    hotspots: [['footprint', '脚印', 'footprint'], ['dino', '恐龙', 'dino'], ['tree', '树', 'tree'], ['river', '河', 'river']],
    storyQ: ['脚印留在了哪里？', ['软泥里', '石头上', '树上', '云里'], 0, '故事说脚印在软软的泥里。'],
    theme: 'valley', sky: ['#e5efd7', '#bad5a1'], ground: '#8caf70', caption: 'Footprints in the valley',
  },
  {
    id: 'd_dino_adventure', title: 'Dinosaur Adventure', level: 'D',
    storyText: 'One day, the baby dinosaur decides to explore the valley. It wants to see the world beyond the hills. It packs some fruit and starts walking. On the way, it meets a wise old turtle. The turtle tells stories about the mountains. The little dinosaur listens with great interest. They cross a river together. They climb a hill together. At the top, the view is wonderful. The baby knows this is the best adventure ever.',
    words: [['adventure', '冒险', 'A big adventure.', '一次大冒险。', '/ədˈventʃə/'], ['explore', '探索', 'It wants to explore.', '它想探索。'], ['wise', '聪明的', 'A wise turtle.', '一只聪明的龟。'], ['view', '景色', 'The view is wonderful.', '景色很美。']],
    goals: ['认读 adventure、explore、wise', '理解旅程与见闻'],
    sentenceZh: ['On the way, it meets a wise old turtle.', '路上它遇到一只聪明的老乌龟。'],
    hotspots: [['dino', '恐龙', 'dino'], ['turtle', '乌龟', 'turtle'], ['hill', '小山', 'hill'], ['fruit', '水果', 'fruit']],
    storyQ: ['小恐龙和谁一起过河爬山？', ['老乌龟', '小鸟', '小狗', '小鱼'], 0, '它和一只聪明的老乌龟同行。'],
    theme: 'valley', sky: ['#e7f0d9', '#bfd8a4'], ground: '#90b273', caption: 'Dinosaur adventure',
  },

  // ---------- E 糖果王国 ----------
  {
    id: 'e_candy_house', title: 'The Candy House', level: 'E',
    storyText: 'At the edge of the forest, there is a strange little house. Its walls are made of sweet pink candy. The roof shines like brown chocolate. Two children walk up to the door slowly. They can smell something wonderfully sweet inside. A kind voice invites them to come in. Inside, the floor is covered with soft cookies. A friendly old woman gives them candy. The children eat happily and laugh together. Outside, the sun begins to set, and they know they must go home soon. This is the sweetest house they have ever seen.',
    words: [['candy', '糖果', 'The candy is sweet.', '糖果很甜。', '/ˈkændi/'], ['roof', '屋顶', 'The roof is brown.', '屋顶是棕色的。'], ['invite', '邀请', 'She invites them in.', '她邀请他们进去。'], ['sweetest', '最甜的', 'The sweetest house.', '最甜的房子。']],
    goals: ['认读 candy、roof、invite', '理解最高级 sweetest'],
    sentenceZh: ['Inside, the floor is covered with soft cookies.', '屋里的地板铺满了软软的饼干。'],
    hotspots: [['house', '糖果屋', 'house'], ['candy', '糖果', 'candy'], ['cookie', '饼干', 'cookie'], ['tree', '树', 'tree']],
    storyQ: ['糖果屋的墙是用什么做的？', ['糖果', '木头', '石头', '玻璃'], 0, '故事说墙是甜甜的粉糖果做的。'],
    theme: 'candy', sky: ['#ffe3ee', '#ffc2d8'], ground: '#f7c9d8', caption: 'The candy house',
  },
  {
    id: 'e_chocolate_river', title: 'Chocolate River', level: 'E',
    storyText: 'Behind the candy house, a wide brown chocolate river flows quietly. The water is warm and tastes very sweet. It moves slowly between the green hills. The children follow the river through the trees. They see small boats made of bread. A kind baker gives them a boat to ride. They float down the sweet brown river. The smell of chocolate fills the warm air. Along the way, they see a cookie castle. They decide to stop and explore it. The river is the most wonderful place. They promise to come back again tomorrow.',
    words: [['chocolate', '巧克力', 'I like chocolate.', '我喜欢巧克力。', '/ˈtʃɒklət/'], ['flow', '流淌', 'The river flows.', '河水流淌。'], ['baker', '面包师', 'The baker is kind.', '面包师很和善。'], ['promise', '承诺', 'They promise to return.', '他们承诺会回来。']],
    goals: ['认读 chocolate、flow、promise', '理解沿河漂流的过程'],
    sentenceZh: ['They float down the sweet brown river.', '他们顺着甜甜的棕色河漂流。'],
    hotspots: [['river', '巧克力河', 'river'], ['boat', '小船', 'boat'], ['baker', '面包师', 'baker'], ['castle', '饼干城堡', 'castle']],
    storyQ: ['孩子们坐什么在河上漂流？', ['面包做的小船', '木头船', '纸船', '树叶'], 0, '故事说小船是面包做的。'],
    theme: 'candy', sky: ['#ffe6ef', '#ffc6da'], ground: '#f3c3d2', caption: 'Chocolate river',
  },
  {
    id: 'e_cookie_castle', title: 'The Cookie Castle', level: 'E',
    storyText: 'The cookie castle stands on a hill of sugar. Its tall walls are made of golden cookies. The door is a large chocolate bar. The children knock gently on the cookie wall. A small voice asks them to come inside. They walk through a hall of candy canes. In the great room, a table is full of cakes. A friendly baker welcomes them with a smile. He tells them the castle secret recipe. The children listen carefully and ask many questions. Before leaving, they each get a cookie. It is a day they will never forget.',
    words: [['castle', '城堡', 'A big castle.', '一座大城堡。', '/ˈkɑːsl/'], ['recipe', '食谱', 'The secret recipe.', '秘密食谱。'], ['welcome', '欢迎', 'He welcomes them.', '他欢迎他们。'], ['forget', '忘记', 'They never forget.', '他们永远不会忘。']],
    goals: ['认读 castle、recipe、welcome', '理解参观与提问的互动'],
    sentenceZh: ['He tells them the castle secret recipe.', '他告诉他们城堡的秘密食谱。'],
    hotspots: [['castle', '城堡', 'castle'], ['cookie', '饼干', 'cookie'], ['baker', '面包师', 'baker'], ['cake', '蛋糕', 'cake']],
    storyQ: ['城堡的大门是什么做的？', ['一块大巧克力', '木头', '铁', '玻璃'], 0, '故事说门是一大块巧克力。'],
    theme: 'candy', sky: ['#ffe5ef', '#ffc4d9'], ground: '#f4c6d5', caption: 'The cookie castle',
  },
  {
    id: 'e_magic_key', title: 'The Magic Candy Key', level: 'E',
    storyText: 'One morning, a girl finds a small golden key. It shines brightly in the warm sunlight. The key is made of hard, sweet candy. She wonders what the key can open. She walks to the old candy shop. The shopkeeper smiles when he sees the key. "This opens the sweetest door," he says. The girl opens a little door behind the shop. Inside, there is a room full of treasures. There are toys and books and jars of candy. She cannot believe her eyes. The magic key has changed her day.',
    words: [['key', '钥匙', 'A golden key.', '一把金钥匙。', '/kiː/'], ['shine', '发光', 'It shines brightly.', '它闪闪发光。'], ['treasure', '宝藏', 'A room of treasures.', '满是宝藏的房间。'], ['believe', '相信', 'She cannot believe it.', '她简直不敢相信。']],
    goals: ['认读 key、shine、treasure', '理解好奇与发现的情节'],
    sentenceZh: ['Inside, there is a room full of treasures.', '里面有一间满是宝藏的房间。'],
    hotspots: [['key', '钥匙', 'key'], ['shop', '糖果店', 'shop'], ['door', '小门', 'door'], ['candy', '糖果', 'candy']],
    storyQ: ['小门后面有什么？', ['满是宝藏的房间', '一只小狗', '一片海', '一辆车'], 0, '故事说门后是一间满是宝藏的房间。'],
    theme: 'candy', sky: ['#ffe7f0', '#ffc7db'], ground: '#f5c8d7', caption: 'The magic candy key',
  },
  {
    id: 'e_sweet_party', title: 'Sweet Party', level: 'E',
    storyText: 'The whole candy kingdom is getting ready for a party. Colorful flags hang between the candy houses. Long tables are covered with cakes and sweets. Music plays softly in the warm evening air. Children put on their best clothes. A band of little musicians plays happy songs. Everyone dances under the bright stars. The queen arrives in a golden carriage. She thanks everyone for their hard work. Then the night sky fills with fireworks. It is a sweet party for everyone. The children will remember it forever.',
    words: [['kingdom', '王国', 'The candy kingdom.', '糖果王国。', '/ˈkɪŋdəm/'], ['flag', '旗帜', 'Colorful flags.', '彩色的旗帜。'], ['queen', '女王', 'The queen arrives.', '女王到了。'], ['firework', '烟花', 'The fireworks are bright.', '烟花很亮。']],
    goals: ['认读 kingdom、queen、firework', '理解庆祝活动的场景'],
    sentenceZh: ['Then the night sky fills with fireworks.', '接着夜空布满了烟花。'],
    hotspots: [['flag', '旗帜', 'flag'], ['cake', '蛋糕', 'cake'], ['queen', '女王', 'queen'], ['firework', '烟花', 'firework']],
    storyQ: ['夜晚的天空出现了什么？', ['烟花', '雪花', '雨', '雾'], 0, '故事说夜空布满烟花。'],
    theme: 'candy', sky: ['#ffe2ed', '#ffbfd6'], ground: '#f6c5d4', caption: 'Sweet party',
  },

  // ---------- F 太空探险 ----------
  {
    id: 'f_fly_to_space', title: "Let's Fly to Space", level: 'F',
    storyText: 'Last night, I looked up at the dark sky. The stars were shining like tiny lights, and I dreamed of flying to space. In my dream, I wore a white spacesuit. I climbed into a big silver rocket. The rocket counted down and left the ground. Earth became smaller and smaller below me. Everything outside the window was dark and quiet, and I floated in the air like a feather. The moon looked close enough to touch. I waved to the friendly stars until my mother called me for breakfast. I woke up smiling at the window. Space is a wonderful place to visit. I really want to fly there one day.',
    words: [['spacesuit', '宇航服', 'A white spacesuit.', '一件白色宇航服。', '/ˈspeɪssuːt/'], ['rocket', '火箭', 'The rocket flies.', '火箭飞起来。'], ['float', '漂浮', 'I float in the air.', '我在空中漂浮。'], ['dream', '梦想', 'I dreamed of space.', '我梦想去太空。']],
    goals: ['认读 rocket、spacesuit、float', '区分梦境与现实'],
    sentenceZh: ['Everything outside the window was dark and quiet, and I floated in the air like a feather.', '窗外漆黑安静，我像羽毛一样在空中漂浮。'],
    hotspots: [['rocket', '火箭', 'rocket'], ['star', '星星', 'star'], ['moon', '月亮', 'moon'], ['earth', '地球', 'earth']],
    storyQ: ['“我”是怎么去太空的？', ['在梦里', '坐飞机', '走路', '游泳'], 0, '故事说是在梦里飞向太空。'],
    theme: 'space', sky: ['#1b1b4b', '#3b2f7a'], ground: '#2b2b5e', caption: 'Fly to space',
  },
  {
    id: 'f_moon_walk', title: 'Walking on the Moon', level: 'F',
    storyText: 'The brave astronaut steps slowly out of the small silver spacecraft. The moon is quiet and gray, and there is no wind and no sound. His boots leave prints in the soft dust. He walks slowly across the empty ground. Earth hangs in the black sky. It looks like a big blue ball, so he takes pictures with his camera. He collects a few small moon rocks. A rover follows him across the surface. The sun shines bright in the dark sky. He jumps high because gravity is weak. Walking on the moon is very strange. He talks to his team far away on Earth. It is the best day of his life.',
    words: [['astronaut', '宇航员', 'The astronaut walks.', '宇航员在行走。', '/ˈæstrənɔːt/'], ['spacecraft', '宇宙飞船', 'The spacecraft is small.', '飞船很小。'], ['gravity', '重力', 'Gravity is weak.', '重力很小。'], ['rover', '月球车', 'A rover follows.', '月球车跟着。']],
    goals: ['认读 astronaut、gravity、rover', '理解月面行走的特点'],
    sentenceZh: ['He jumps high because gravity is weak.', '因为重力小，他跳得很高。'],
    hotspots: [['astronaut', '宇航员', 'astronaut'], ['moon', '月亮', 'moon'], ['rover', '月球车', 'rover'], ['earth', '地球', 'earth']],
    storyQ: ['宇航员为什么跳得很高？', ['重力很小', '风很大', '地面很软很黏', '他在做梦'], 0, '故事说 because gravity is weak。'],
    theme: 'space', sky: ['#171738', '#2e2a63'], ground: '#3a3a55', caption: 'Walking on the moon',
  },
  {
    id: 'f_planet_friends', title: 'My Planet Friends', level: 'F',
    storyText: 'Far away, there is a colorful round planet. It has rings of gold and blue. On this planet, friendly creatures live. They have bright eyes and soft fur. One of them comes to meet me. He gives me a small purple flower. We play games under the two suns, and the sky changes color every hour. We share stories about our different worlds. He teaches me to fly with no wings. I tell him about the oceans on Earth. We promise to meet again next year. The planet feels like a second home. I wave goodbye as my rocket leaves. My planet friends are very special. I will never forget them.',
    words: [['planet', '行星', 'A colorful planet.', '一颗彩色行星。', '/ˈplænɪt/'], ['creature', '生物', 'Friendly creatures.', '友好的生物。'], ['ring', '环', 'Rings of gold.', '金色的环。'], ['special', '特别的', 'They are special.', '他们很特别。']],
    goals: ['认读 planet、creature、special', '理解跨星球友谊'],
    sentenceZh: ['We share stories about our different worlds.', '我们分享各自世界的故事。'],
    hotspots: [['planet', '行星', 'planet'], ['alien', '外星人', 'alien'], ['flower', '花', 'flower'], ['rocket', '火箭', 'rocket']],
    storyQ: ['行星朋友送了“我”什么？', ['一朵紫色小花', '一块石头', '一本书', '一顶帽子'], 0, '故事说他送了一朵紫色小花。'],
    theme: 'space', sky: ['#1c1c4e', '#40307c'], ground: '#2d2d60', caption: 'My planet friends',
  },
  {
    id: 'f_little_alien', title: 'The Little Alien', level: 'F',
    storyText: 'A little alien lands in my garden at night. He is small and green. His eyes are big and round. At first, I feel a little afraid, but he smiles and says hello. We sit under the old apple tree. He tells me about his home far away. His world has three moons. The people there can fly. They never get sick or sad. His spaceship is shaped like a silver dish. The stars above us twinkle very brightly. I ask him many questions. He listens and laughs at my jokes. Before he leaves, we become good friends. He gives me a shiny stone. I will keep it always.',
    words: [['alien', '外星人', 'A little alien.', '一个小外星人。', '/ˈeɪliən/'], ['spaceship', '飞船', 'His spaceship is silver.', '他的飞船是银色的。'], ['twinkle', '闪烁', 'The stars twinkle.', '星星闪烁。'], ['shiny', '闪亮的', 'A shiny stone.', '一块闪亮的石头。']],
    goals: ['认读 alien、twinkle、shiny', '理解从害怕到交友的变化'],
    sentenceZh: ['Before he leaves, we become good friends.', '在他离开前，我们成了好朋友。'],
    hotspots: [['alien', '外星人', 'alien'], ['tree', '苹果树', 'tree'], ['star', '星星', 'star'], ['spaceship', '飞船', 'spaceship']],
    storyQ: ['一开始“我”见到外星人感觉如何？', ['有点害怕', '非常生气', '很困', '很难过'], 0, '故事说 At first, I feel a little afraid。'],
    theme: 'space', sky: ['#191940', '#302968'], ground: '#2a2a55', caption: 'The little alien',
  },
  {
    id: 'f_back_to_earth', title: 'Back to Earth', level: 'F',
    storyText: 'After a long time in space, it is time to go home. The astronaut closes the small door. The rocket turns around above the moon. It points toward the blue planet. The journey back is quiet and slow. Earth grows bigger every day. Soon, green fields appear below. The rocket lands safely on the ground. The astronaut opens the door and steps out. His family runs to meet him. They hug him tightly and cry with joy. He looks up at the sky. The moon is still there, small and far. He knows he will go back someday. Home is the best place of all.',
    words: [['journey', '旅程', 'The journey is long.', '旅程很长。', '/ˈdʒɜːni/'], ['safely', '安全地', 'It lands safely.', '它安全着陆。'], ['joy', '喜悦', 'They cry with joy.', '他们高兴得哭了。'], ['someday', '某一天', 'I will go someday.', '我某天会去。']],
    goals: ['认读 journey、safely、joy', '理解返航与回家主题'],
    sentenceZh: ['They hug him tightly and cry with joy.', '他们紧紧拥抱他，高兴得哭了。'],
    hotspots: [['rocket', '火箭', 'rocket'], ['earth', '地球', 'earth'], ['moon', '月亮', 'moon'], ['family', '家人', 'family']],
    storyQ: ['宇航员回到哪里？', ['地球的家', '月球', '火星', '空间站'], 0, '故事讲的是回到地球的家。'],
    theme: 'space', sky: ['#1a1a46', '#352b70'], ground: '#2c2c5c', caption: 'Back to Earth',
  },

  // ---------- G 童话城堡 ----------
  {
    id: 'g_princess_garden', title: "The Princess's Garden", level: 'G',
    storyText: 'Behind the tall castle walls, there was a quiet garden. The princess visited it every morning and she loved the flowers and the old stone fountain. One spring, the flowers did not bloom at all. The princess felt sad and worried. She asked the gardener what was wrong. He said the soil had become too dry. She decided to carry water from the well. Every day she worked under the warm sun. Her hands hurt, but she never stopped. Slowly, green leaves appeared on the plants. Then, one morning, the first pink flower opened. The whole garden was alive again. The birds returned to sing in the trees. The princess smiled because she had helped it. Her kindness was remembered for many years. She learned that patience and care can bring beauty back.',
    words: [['princess', '公主', 'The princess smiles.', '公主笑了。', '/ˌprɪnˈses/'], ['fountain', '喷泉', 'An old fountain.', '一座旧喷泉。'], ['patience', '耐心', 'She has patience.', '她很有耐心。'], ['kindness', '善良', 'Her kindness.', '她的善良。']],
    goals: ['认读 princess、patience、kindness', '理解耐心与照料带来的改变'],
    sentenceZh: ['She learned that patience and care can bring beauty back.', '她明白了耐心和照料能让美丽回归。'],
    hotspots: [['princess', '公主', 'princess'], ['flower', '花', 'flower'], ['fountain', '喷泉', 'fountain'], ['bird', '小鸟', 'bird']],
    storyQ: ['花园为什么又活过来了？', ['公主坚持浇水照料', '下了一场大雨', '别人送了花', '花园被拆了'], 0, '因为公主每天从井里提水浇灌。'],
    theme: 'castle', sky: ['#f3e6ff', '#d9bff0'], ground: '#c7b6da', caption: "The princess's garden",
  },
  {
    id: 'g_magic_key', title: 'The Magic Key', level: 'G',
    storyText: 'In the castle library, there was an old silver key. Nobody knew what it could open. A brave boy found it one rainy afternoon, and the key felt warm in his hand. He searched every door in the castle. None of them fit the small key. Then he noticed a tiny door behind the books. It was almost hidden by an old curtain. He turned the key and the door opened. Inside, there was a room full of light. Books floated in the air. A kind voice told him a story. The room held all the stories ever written. The boy listened until the sun went down. He promised to protect the little room. He understood that magic lives inside every book. The key stayed with him always. From that day, he read more than ever.',
    words: [['library', '图书馆', 'In the library.', '在图书馆里。', '/ˈlaɪbrəri/'], ['curtain', '窗帘', 'Behind the curtain.', '在窗帘后面。'], ['magic', '魔法', 'The magic key.', '神奇的钥匙。'], ['protect', '保护', 'He protects the room.', '他保护那个房间。']],
    goals: ['认读 library、magic、protect', '理解“书中自有魔法”的主题'],
    sentenceZh: ['He understood that magic lives inside every book.', '他明白了魔法就在每一本书里。'],
    hotspots: [['key', '钥匙', 'key'], ['book', '书', 'book'], ['door', '小门', 'door'], ['library', '图书馆', 'library']],
    storyQ: ['那把小钥匙打开了什么？', ['书后的小门', '城堡大门', '一个盒子', '一扇窗'], 0, '钥匙打开了书后面的一扇小门。'],
    theme: 'castle', sky: ['#f1e4ff', '#d6b9ee'], ground: '#c3b0d8', caption: 'The magic key',
  },
  {
    id: 'g_brave_knight', title: 'The Brave Knight', level: 'G',
    storyText: 'A young knight wanted to protect his village. He was not the strongest fighter, but his heart was full of courage. A big dragon lived on the mountain. Every year, it took the village sheep. The people were afraid and sad. The knight decided to climb the mountain alone. He brought only a small shield. On the top, he met the dragon. It was larger than a house. The knight did not run away. He spoke to the dragon gently. He asked why it was always hungry. The dragon was lonely and cold. The knight offered to bring it food. In return, the dragon promised to leave the sheep. The people thanked the brave young knight. He learned that kindness can be stronger than a sword. From then on, the village lived in peace.',
    words: [['knight', '骑士', 'A brave knight.', '勇敢的骑士。', '/naɪt/'], ['courage', '勇气', 'Full of courage.', '充满勇气。'], ['dragon', '龙', 'A big dragon.', '一条大龙。'], ['shield', '盾牌', 'A small shield.', '一面小盾牌。']],
    goals: ['认读 knight、courage、dragon', '理解善良胜于武力'],
    sentenceZh: ['He learned that kindness can be stronger than a sword.', '他明白了善良可以胜过剑。'],
    hotspots: [['knight', '骑士', 'knight'], ['dragon', '龙', 'dragon'], ['shield', '盾牌', 'shield'], ['mountain', '山', 'mountain']],
    storyQ: ['骑士怎样让龙不再带走羊？', ['答应给它送食物', '用剑打败它', '把它赶走', '爬上山顶'], 0, '骑士提出送食物，龙答应不再带走羊。'],
    theme: 'castle', sky: ['#efe3ff', '#d2b6ea'], ground: '#bfaed4', caption: 'The brave knight',
  },
  {
    id: 'g_magic_storybook', title: 'The Magic Storybook', level: 'G',
    storyText: 'The old storybook sat on the highest shelf. Its cover was blue with golden stars. At night, the book began to glow, and a curious girl opened it carefully. Suddenly, she was standing inside the story. The characters looked at her in surprise. A kind queen invited her to join the adventure. Together, they walked through a forest of words. Each sentence became a step. Every page showed a new place. Sometimes the path was dark and difficult. The girl felt afraid, but she continued. Her mother smiled when she saw the glowing book. She learned that stories can teach us courage. Some magic is meant to be kept secret. When the book closed, she was home again. She kept the memory of that night. She knew she would return to the story soon.',
    words: [['storybook', '故事书', 'A magic storybook.', '一本神奇的故事书。', '/ˈstɔːribʊk/'], ['glow', '发光', 'The book glows.', '书发光了。'], ['character', '角色', 'The characters.', '故事里的角色。'], ['memory', '记忆', 'A happy memory.', '一段美好的记忆。']],
    goals: ['认读 storybook、glow、memory', '理解阅读带来的勇气'],
    sentenceZh: ['She learned that stories can teach us courage.', '她明白了故事能教会我们勇气。'],
    hotspots: [['book', '故事书', 'book'], ['queen', '女王', 'queen'], ['star', '星星', 'star'], ['shelf', '书架', 'shelf']],
    storyQ: ['女孩在故事里和谁一起冒险？', ['一位善良的女王', '一只猫', '她妈妈', '一条龙'], 0, '一位善良的女王邀请她一起冒险。'],
    theme: 'castle', sky: ['#f2e6ff', '#d8bdf0'], ground: '#c6b5da', caption: 'The magic storybook',
  },
  {
    id: 'g_kingdom_celebration', title: 'The Kingdom Celebration', level: 'G',
    storyText: 'The whole kingdom prepared for a great celebration all week. It was the queen birthday. Colorful banners hung from every tower, and musicians practiced in the great hall. Cooks made a huge cake with fruit. Children made cards with bright pictures. The princess invited all her friends. Even the old gardener came. When the queen arrived, everyone stood up, and the hall was filled with happy voices. The band played a joyful song. The queen thanked her people warmly. She said the kingdom was like a family. Then everyone ate cake together. Fireworks lit up the night sky. The princess looked at the happy crowd. She felt very proud of her home. It was a celebration nobody would forget.',
    words: [['celebration', '庆典', 'A great celebration.', '一场盛大的庆典。', '/ˌselɪˈbreɪʃn/'], ['banner', '横幅', 'Colorful banners.', '彩色的旗帜。'], ['crowd', '人群', 'The happy crowd.', '快乐的人群。'], ['proud', '自豪的', 'She feels proud.', '她感到自豪。']],
    goals: ['认读 celebration、banner、proud', '理解庆典与团聚的主题'],
    sentenceZh: ['It was a celebration nobody would forget.', '这是一场没人会忘记的庆典。'],
    hotspots: [['castle', '城堡', 'castle'], ['cake', '蛋糕', 'cake'], ['queen', '女王', 'queen'], ['firework', '烟花', 'firework']],
    storyQ: ['大家为什么聚在一起？', ['庆祝女王的生日', '迎接冬天', '种树', '比赛'], 0, '故事说那天是女王的生日。'],
    theme: 'castle', sky: ['#f4e8ff', '#dcbff2'], ground: '#c9b8dc', caption: 'The kingdom celebration',
  },
]

/** 全局中文释义池与句意池，用于生成干扰项 */
const ALL_ZH = RAW_BOOKS.flatMap((b) => b.words.map((w) => w[1]))
const ALL_SENTENCE_ZH = RAW_BOOKS.map((b) => b.sentenceZh[1])

function buildQuestions(raw: RawBook, seed: number): StoryQuestion[] {
  const word = raw.words[0]
  const meaning = shuffleOptions(
    word[1],
    distractors(ALL_ZH, word[1], 3, seed),
    seed,
  )
  const sentence = shuffleOptions(
    raw.sentenceZh[1],
    distractors(ALL_SENTENCE_ZH, raw.sentenceZh[1], 3, seed + 1),
    seed + 1,
  )
  return [
    {
      id: `${raw.id}_q1`,
      type: 'word-meaning',
      prompt: `单词 “${word[0]}” 是什么意思？`,
      options: meaning.options,
      answer: meaning.answer,
      explanation: `“${word[0]}” 的意思是「${word[1]}」。例：${word[2]}（${word[3]}）`,
    },
    {
      id: `${raw.id}_q2`,
      type: 'sentence-meaning',
      prompt: `句子 “${raw.sentenceZh[0]}” 的正确意思是？`,
      options: sentence.options,
      answer: sentence.answer,
      explanation: `“${raw.sentenceZh[0]}” 意思是「${raw.sentenceZh[1]}」。`,
    },
    {
      id: `${raw.id}_q3`,
      type: 'story',
      prompt: raw.storyQ[0],
      options: raw.storyQ[1],
      answer: raw.storyQ[2],
      explanation: raw.storyQ[3],
    },
  ]
}

function buildPages(raw: RawBook): StoryPage[] {
  const sentences = splitSentences(raw.storyText)
  const pages: StoryPage[] = []
  const perPage = 2
  for (let i = 0; i < sentences.length; i += perPage) {
    const scene: StoryScene = {
      theme: raw.theme,
      sky: raw.sky,
      ground: raw.ground,
      caption: raw.caption,
      hotspots: makeHotspots(raw.hotspots),
    }
    pages.push({ index: pages.length, sentences: sentences.slice(i, i + perPage), scene })
  }
  return pages
}

function buildBook(raw: RawBook, seed: number): StoryBook {
  const sentences = splitSentences(raw.storyText)
  const targetWords = makeWords(raw.words)
  return {
    id: raw.id,
    title: raw.title,
    level: raw.level,
    storyText: raw.storyText,
    pages: buildPages(raw),
    sentences,
    targetWords,
    learningGoals: raw.goals,
    metrics: computeMetrics(raw.storyText, targetWords.map((w) => w.en)),
    questions: buildQuestions(raw, seed),
  }
}

export const STORY_BOOKS: StoryBook[] = RAW_BOOKS.map((b, i) => buildBook(b, i + 1))

export const STORY_BOOK_BY_ID: Record<string, StoryBook> = Object.fromEntries(
  STORY_BOOKS.map((b) => [b.id, b]),
)

export function booksForLevel(level: StoryLevelId): StoryBook[] {
  return STORY_BOOKS.filter((b) => b.level === level)
}
