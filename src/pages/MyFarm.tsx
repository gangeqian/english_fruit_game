import { useRef, useState } from 'react'
import type { AnimalId, CropId, FarmSave, OwnedAnimal, SaveData } from '../types'
import { ANIMAL_DEFS, CROP_DEFS, LAND_PRICES, MAX_LAND } from '../types'
import {
  animalDef,
  buyAnimal,
  collectEggs,
  cropDef,
  cropStage,
  feedAnimal,
  harvestCrop,
  plantCrop,
  sellBasket,
  sellEggs,
  sellPig,
  sellWool,
  tillPlot,
  unlockLand,
  waterCrop,
} from '../farm/logic'
import { AnimalArt, BasketArt, CropArt, EggIcon, FarmWorldArt, PenArt, TilledSoilArt, WildSoilArt, WoolIcon } from '../components/FarmArt'

interface Props {
  save: SaveData
  onSave: (s: SaveData) => void
  onBack: () => void
}

const EMPTY_FARM: FarmSave = {
  feed: 0, water: 0, commonEggs: 0, goldenEggs: 0, wool: 0,
  animals: [], plots: [], landUnlocked: 1, basket: {}, totalEggs: 0, totalHarvest: 0,
}

const PENS: { id: AnimalId; label: string }[] = [
  { id: 'chicken', label: '鸡圈' },
  { id: 'duck', label: '鸭圈' },
  { id: 'goose', label: '鹅圈' },
  { id: 'sheep', label: '羊圈' },
  { id: 'pig', label: '猪圈' },
]

type Tab = 'pasture' | 'field'

export default function MyFarm({ save, onSave, onBack }: Props) {
  const farm = save.farm ?? EMPTY_FARM
  const [notice, setNotice] = useState<string | null>(null)
  const [tab, setTab] = useState<Tab>('pasture')
  const [slide, setSlide] = useState<'left' | 'right' | null>(null)
  const touchXRef = useRef<number | null>(null)
  const [selected, setSelected] = useState<string | null>(null)
  const [shopOpen, setShopOpen] = useState(false)
  const [seedFor, setSeedFor] = useState<number | null>(null)

  const showNotice = (text: string) => {
    setNotice(text)
    window.setTimeout(() => setNotice(null), 1800)
  }
  const applyFarm = (nextFarm: FarmSave, starsDelta = 0) => {
    onSave({ ...save, stars: save.stars + starsDelta, farm: nextFarm })
  }

  // 双区域切换：点按钮或左右滑动
  const switchTo = (next: Tab, dir?: 'left' | 'right') => {
    if (next === tab) return
    setSlide(dir ?? (next === 'field' ? 'left' : 'right'))
    setTab(next)
    setSelected(null)
    setSeedFor(null)
    window.setTimeout(() => setSlide(null), 260)
  }
  const onTouchStart = (e: React.TouchEvent) => { touchXRef.current = e.touches[0].clientX }
  const onTouchEnd = (e: React.TouchEvent) => {
    const startX = touchXRef.current
    touchXRef.current = null
    if (startX === null) return
    const dx = e.changedTouches[0].clientX - startX
    if (Math.abs(dx) > 45) switchTo(tab === 'pasture' ? 'field' : 'pasture', dx < 0 ? 'left' : 'right')
  }

  // ===== 牧场 =====
  const handleBuyAnimal = (type: AnimalId) => {
    const result = buyAnimal(farm, type, save.stars, `a_${Date.now()}_${Math.floor(Math.random() * 1000)}`)
    if (!result) {
      showNotice(save.stars < animalDef(type).price ? '星星还不够，再去玩一局吧' : '买不了啦')
      return
    }
    applyFarm(result.farm, -result.cost)
    setShopOpen(false)
    showNotice(`买了一只${animalDef(type).name}，它住进圈里啦`)
  }

  const handleFeed = (uid: string) => {
    const result = feedAnimal(farm, uid, Math.random())
    if (!result) { showNotice('饲料不够啦，玩一局就能收获'); return }
    applyFarm(result.farm)
    const animal = farm.animals.find((a) => a.uid === uid)!
    const name = animalDef(animal.type).name
    if (result.egg === 'golden') showNotice(`${name}下了一颗金蛋！`)
    else if (result.egg === 'common') showNotice(`${name}下了一颗蛋`)
    else if (animalDef(animal.type).product === 'wool') showNotice(`${name}长出了羊毛`)
    else if (animalDef(animal.type).product === 'meat') showNotice(result.grew ? `${name}长大啦，可以出栏` : `${name}吃饱了，再喂喂`)
    else showNotice(result.grew ? `${name}长大啦！` : `${name}吃饱了`)
  }

  const handleCollect = (uid: string) => {
    const next = collectEggs(farm, uid)
    if (!next) { showNotice('还没有东西可以收'); return }
    applyFarm(next)
    showNotice('收进库存啦')
  }

  const handleSellPig = (uid: string) => {
    const result = sellPig(farm, uid)
    if (!result) { showNotice('小猪还没长大'); return }
    applyFarm(result.farm, result.stars)
    setSelected(null)
    showNotice(`小猪出栏，换到 ${result.stars} 颗星星`)
  }

  const handleSellEgg = (kind: 'common' | 'golden') => {
    const result = sellEggs(farm, kind)
    if (!result) { showNotice(kind === 'common' ? '要攒够 3 颗普通蛋' : '还没有金蛋'); return }
    applyFarm(result.farm, result.stars)
    showNotice(`换到了 ${result.stars} 颗星星`)
  }

  const handleSellWool = () => {
    const result = sellWool(farm)
    if (!result) { showNotice('要攒够 3 团羊毛'); return }
    applyFarm(result.farm, result.stars)
    showNotice(`羊毛换到了 ${result.stars} 颗星星`)
  }

  // ===== 农田 =====
  const handleUnlockLand = () => {
    const result = unlockLand(farm)
    if (!result) { showNotice('地都开垦完啦'); return }
    if (save.stars < result.cost) { showNotice(`需要 ${result.cost} 颗星星开垦`); return }
    applyFarm(result.farm, -result.cost)
    showNotice('新的一块地开垦好啦')
  }
  const handleTill = (index: number) => {
    const next = tillPlot(farm, index)
    if (!next) { showNotice('这块地不用再翻啦'); return }
    applyFarm(next)
    showNotice('土翻好了，可以播种啦')
  }
  const handlePlant = (index: number, crop: CropId) => {
    const mid = plantCrop(farm, index, crop)
    if (!mid) { showNotice('要先翻土才能播种'); return }
    if (save.stars < cropDef(crop).seedPrice) { showNotice('星星不够买种子'); return }
    applyFarm(mid, -cropDef(crop).seedPrice)
    setSeedFor(null)
    showNotice(`种下${cropDef(crop).name}，多浇几次水就结果啦`)
  }
  const handleWater = (index: number) => {
    const result = waterCrop(farm, index)
    if (!result) { showNotice('浇水次数不够，玩一局再来'); return }
    applyFarm(result.farm)
    showNotice(result.ready ? '结果啦，快收进果篮' : '浇了一次水，苗又长了')
  }
  const handleHarvest = (index: number) => {
    const result = harvestCrop(farm, index)
    if (!result) { showNotice('还没结果呢'); return }
    applyFarm(result.farm)
    showNotice(`摘下${cropDef(result.crop).name}，放进果篮啦 (+${result.feed} 饲料)`)
  }
  const handleSellBasket = () => {
    const result = sellBasket(farm)
    if (!result) { showNotice('果篮还是空的'); return }
    applyFarm(result.farm, result.stars)
    showNotice(`卖掉 ${result.count} 个果子，换到 ${result.stars} 颗星星`)
  }

  const selectedAnimal: OwnedAnimal | undefined = farm.animals.find((a) => a.uid === selected)
  const basketCount = Object.values(farm.basket).reduce<number>((n, v) => n + (v ?? 0), 0)

  return (
    <div className="app-shell farm-page">
      <header className="simple-topbar">
        <button className="icon-btn" onClick={onBack} aria-label="返回乐园首页">‹</button>
        <h2>我的农场</h2>
        <span className="star-pill small"><span className="star-icon">★</span>{save.stars}</span>
      </header>

      <main className="farm-main">
        <section className="farm-world">
          <FarmWorldArt />
          <div className="farm-world-label">我的大农场</div>
        </section>

        <div className="farm-tabs" role="tablist" aria-label="选择区域">
          <button role="tab" aria-selected={tab === 'pasture'} className={`farm-tab ${tab === 'pasture' ? 'active' : ''}`} onClick={() => switchTo('pasture')}>
            🐔 牧场
          </button>
          <button role="tab" aria-selected={tab === 'field'} className={`farm-tab ${tab === 'field' ? 'active' : ''}`} onClick={() => switchTo('field')}>
            🌾 农田
          </button>
        </div>

        <div className="farm-tab-viewport" onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
          <div className={`farm-tab-pane ${slide ? `slide-${slide}` : ''}`} key={tab}>
            {tab === 'pasture' ? (
              <section className="farm-panel pasture-panel">
                <section className="farm-resources">
                  <div className="res-chip"><span className="res-emoji">🌾</span><span>饲料</span><strong>{farm.feed}</strong></div>
                  <div className="res-chip"><span className="res-emoji"><EggIcon /></span><span>蛋</span><strong>{farm.commonEggs + farm.goldenEggs}</strong></div>
                  <div className="res-chip"><span className="res-emoji"><WoolIcon /></span><span>羊毛</span><strong>{farm.wool}</strong></div>
                </section>

                <div className="section-head">
                  <h3>牧场 · 小动物在圈里溜达</h3>
                  <button className="text-btn" onClick={() => setShopOpen(!shopOpen)}>{shopOpen ? '收起商店' : '+ 买小动物'}</button>
                </div>
                {shopOpen && (
                  <div className="animal-shop-grid">
                    {ANIMAL_DEFS.map((d) => (
                      <button key={d.id} className="animal-shop-tile" onClick={() => handleBuyAnimal(d.id)}>
                        <AnimalArt type={d.id} />
                        <strong>{d.name}</strong>
                        <small>{d.product === 'egg' ? `下蛋 · 金蛋${Math.round(d.goldenRate * 100)}%` : d.product === 'wool' ? '剪羊毛换星' : `养大出栏 ★${d.sellValue}`}</small>
                        <span className="price">★ {d.price}</span>
                      </button>
                    ))}
                  </div>
                )}
                <div className="pens-grid">
                  {PENS.map((pen) => {
                    const animals = farm.animals.filter((a) => a.type === pen.id)
                    return (
                      <div key={pen.id} className="pen">
                        <PenArt type={pen.id} />
                        <div className="pen-title">{pen.label}{animals.length > 0 && <span>×{animals.length}</span>}</div>
                        <div className="pen-animals">
                          {animals.length === 0 ? (
                            <button className="pen-empty" onClick={() => setShopOpen(true)}>空空的，买一只 ›</button>
                          ) : (
                            animals.map((a, i) => (
                              <button
                                key={a.uid}
                                className={`pen-animal ${selected === a.uid ? 'on' : ''}`}
                                style={{ animationDelay: `${i * 0.7}s`, animationDuration: `${5 + (i % 3)}s` }}
                                onClick={() => setSelected(selected === a.uid ? null : a.uid)}
                                aria-label={`${animalDef(a.type).name}，点一下喂食`}
                              >
                                <AnimalArt type={a.type} grown={a.grown} />
                                {(a.pendingCommon + a.pendingGolden + a.pendingWool) > 0 && <span className="product-badge">●</span>}
                              </button>
                            ))
                          )}
                        </div>
                      </div>
                    )
                  })}
                </div>
                {selectedAnimal && (
                  <div className="animal-action-bar">
                    <div className="action-info">
                      <strong>{selectedAnimal.grown ? '大' : '小'}{animalDef(selectedAnimal.type).name}</strong>
                      <small>喂了 {selectedAnimal.feedCount}/{animalDef(selectedAnimal.type).growNeed} 次</small>
                    </div>
                    <button className="mini-btn" onClick={() => handleFeed(selectedAnimal.uid)}>喂食 🌾</button>
                    {(selectedAnimal.pendingCommon + selectedAnimal.pendingGolden + selectedAnimal.pendingWool) > 0 && (
                      <button className="mini-btn collect" onClick={() => handleCollect(selectedAnimal.uid)}>收起来</button>
                    )}
                    {selectedAnimal.type === 'pig' && selectedAnimal.grown && (
                      <button className="mini-btn harvest" onClick={() => handleSellPig(selectedAnimal.uid)}>出栏 ★{animalDef('pig').sellValue}</button>
                    )}
                  </div>
                )}
                <div className="exchange-row">
                  <button className="exchange-btn" onClick={() => handleSellEgg('common')}><EggIcon /><span>3 蛋 → ★5</span></button>
                  <button className="exchange-btn golden" onClick={() => handleSellEgg('golden')}><EggIcon golden /><span>金蛋 → ★15</span></button>
                  <button className="exchange-btn" onClick={handleSellWool}><WoolIcon /><span>3 羊毛 → ★8</span></button>
                </div>
              </section>
            ) : (
              <section className="farm-panel field-panel">
                <section className="farm-resources">
                  <div className="res-chip"><span className="res-emoji">💧</span><span>浇水</span><strong>{farm.water}</strong></div>
                  <div className="res-chip"><span className="res-emoji"><BasketArt count={basketCount} /></span><span>果篮</span><strong>{basketCount}</strong></div>
                </section>

                <div className="basket-card">
                  <div className="basket-head">
                    <BasketArt count={basketCount} />
                    <div>
                      <strong>我的果篮</strong>
                      <small>{basketCount > 0 ? '收获的果子都在这里' : '收获的果实会存进来'}</small>
                    </div>
                    <button className="mini-btn harvest" onClick={handleSellBasket} disabled={basketCount === 0}>卖果子换星</button>
                  </div>
                  {basketCount > 0 && (
                    <div className="basket-items">
                      {CROP_DEFS.filter((c) => (farm.basket[c.id] ?? 0) > 0).map((c) => (
                        <span key={c.id} className="basket-item"><CropArt crop={c.id} stage={4} maxStage={4} />{c.name} ×{farm.basket[c.id]}</span>
                      ))}
                    </div>
                  )}
                </div>

                <p className="farm-hint">荒地先翻土 → 播种 → 浇水，看着它出芽、长叶、开花、结果，最后摘进果篮</p>

                <div className="field-grid">
                  {farm.plots.slice(0, farm.landUnlocked).map((plot, i) => {
                    const def = plot.crop ? cropDef(plot.crop) : null
                    const stage = def ? cropStage(plot, def) : 0
                    const stageLabel = ['埋着种子', '破土出芽', '长出新叶', '开花啦', '结果啦'][stage]
                    return (
                      <div key={i} className={`field-plot ${plot.ready ? 'ready' : ''}`}>
                        {plot.crop ? (
                          <>
                            <CropArt crop={plot.crop} stage={stage} maxStage={4} />
                            <strong>{def?.name}</strong>
                            <small>{plot.ready ? '可以摘啦' : `${stageLabel} · 浇 ${plot.waterCount}/${def?.waterNeed}`}</small>
                            {plot.ready ? (
                              <button className="mini-btn harvest" onClick={() => handleHarvest(i)}>摘进果篮 🧺</button>
                            ) : (
                              <button className="mini-btn" onClick={() => handleWater(i)}>浇水 💧</button>
                            )}
                          </>
                        ) : plot.tilled ? (
                          <>
                            <TilledSoilArt />
                            <strong>翻好的土</strong>
                            <button className="mini-btn" onClick={() => setSeedFor(seedFor === i ? null : i)}>播种</button>
                            {seedFor === i && (
                              <div className="seed-menu">
                                {CROP_DEFS.map((c) => (
                                  <button key={c.id} onClick={() => handlePlant(i, c.id)}>
                                    {c.name} <span>★{c.seedPrice} · 浇{c.waterNeed}次 · 卖★{c.rewardStars}</span>
                                  </button>
                                ))}
                              </div>
                            )}
                          </>
                        ) : (
                          <>
                            <WildSoilArt />
                            <strong>荒地</strong>
                            <button className="mini-btn" onClick={() => handleTill(i)}>翻土 🪓</button>
                          </>
                        )}
                      </div>
                    )
                  })}
                </div>
                {farm.landUnlocked < MAX_LAND && (
                  <button className="unland-btn" onClick={handleUnlockLand}>开垦新地块，需要 ★ {LAND_PRICES[farm.landUnlocked]}</button>
                )}
              </section>
            )}
          </div>
        </div>

        <p className="farm-swipe-hint">← 左右滑动切换牧场和农田 →</p>

        {notice && <div className="toast" role="status">{notice}</div>}
      </main>
    </div>
  )
}
