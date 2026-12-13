import { useState } from 'react'
import type { AnimalId, CropId, FarmSave, SaveData } from '../types'
import { ANIMAL_DEFS, CROP_DEFS, LAND_PRICES, MAX_LAND } from '../types'
import {
  buyAnimal,
  collectEggs,
  cropDef,
  feedAnimal,
  harvestCrop,
  plantCrop,
  sellEggs,
  unlockLand,
  waterCrop,
  animalDef,
} from '../farm/logic'
import { AnimalArt, CropArt, EggIcon, FieldSceneArt, PastureSceneArt } from '../components/FarmArt'

interface Props {
  save: SaveData
  onSave: (s: SaveData) => void
  onBack: () => void
}

const EMPTY_FARM: FarmSave = {
  feed: 0, water: 0, commonEggs: 0, goldenEggs: 0,
  animals: [], plots: [], landUnlocked: 1, totalEggs: 0, totalHarvest: 0,
}

export default function MyFarm({ save, onSave, onBack }: Props) {
  const farm = save.farm ?? EMPTY_FARM
  const [tab, setTab] = useState<'pasture' | 'field'>('pasture')
  const [notice, setNotice] = useState<string | null>(null)
  const [animUid, setAnimUid] = useState<string | null>(null)
  const [buyOpen, setBuyOpen] = useState(false)
  const [seedCrop, setSeedCrop] = useState<number | null>(null)

  const showNotice = (text: string) => {
    setNotice(text)
    window.setTimeout(() => setNotice(null), 1800)
  }

  const applyFarm = (nextFarm: FarmSave, starsDelta = 0) => {
    onSave({ ...save, stars: save.stars + starsDelta, farm: nextFarm })
  }

  // ===== 牧场操作 =====
  const handleBuyAnimal = (type: AnimalId) => {
    const result = buyAnimal(farm, type, save.stars, `a_${Date.now()}_${Math.floor(Math.random() * 1000)}`)
    if (!result) {
      showNotice(save.stars < animalDef(type).price ? '星星还不够，再去玩一局吧' : '买不了啦')
      return
    }
    applyFarm(result.farm, -result.cost)
    setBuyOpen(false)
    showNotice(`买了一只${animalDef(type).name}，去喂它吧`)
  }

  const handleFeed = (uid: string) => {
    const result = feedAnimal(farm, uid, Math.random())
    if (!result) {
      showNotice('饲料不够啦，玩一局就能收获饲料')
      return
    }
    applyFarm(result.farm)
    setAnimUid(uid)
    window.setTimeout(() => setAnimUid(null), 420)
    const animal = farm.animals.find((a) => a.uid === uid)!
    const name = animalDef(animal.type).name
    if (result.egg === 'golden') showNotice(`${name}下了一颗金蛋！`)
    else if (result.egg === 'common') showNotice(`${name}下了一颗蛋`)
    else showNotice(result.grew ? `${name}长大啦！` : `${name}吃饱了，再喂喂它`)
  }

  const handleCollect = (uid: string) => {
    const next = collectEggs(farm, uid)
    if (!next) { showNotice('还没有蛋可以收'); return }
    applyFarm(next)
    showNotice('鸡蛋收进库存啦')
  }

  const handleSell = (kind: 'common' | 'golden') => {
    const result = sellEggs(farm, kind)
    if (!result) { showNotice(kind === 'common' ? '要攒够 3 颗普通蛋' : '还没有金蛋'); return }
    applyFarm(result.farm, result.stars)
    showNotice(`换到了 ${result.stars} 颗星星`)
  }

  // ===== 农田操作 =====
  const handleUnlockLand = () => {
    const result = unlockLand(farm)
    if (!result) { showNotice('地都开垦完啦'); return }
    if (save.stars < result.cost) { showNotice(`需要 ${result.cost} 颗星星开垦`); return }
    applyFarm(result.farm, -result.cost)
    showNotice('新的一块地开垦好啦')
  }

  const handlePlant = (index: number, crop: CropId) => {
    const mid = plantCrop(farm, index, crop)
    if (!mid) { showNotice('这块地不能种'); return }
    if (save.stars < cropDef(crop).seedPrice) { showNotice('星星不够买种子'); return }
    applyFarm(mid, -cropDef(crop).seedPrice)
    setSeedCrop(null)
    showNotice(`种下${cropDef(crop).name}啦，记得浇水`)
  }

  const handleWater = (index: number) => {
    const result = waterCrop(farm, index)
    if (!result) { showNotice('浇水次数不够，玩一局再来'); return }
    applyFarm(result.farm)
    showNotice(result.ready ? '长大啦，可以收了' : '浇了一次水')
  }

  const handleHarvest = (index: number) => {
    const result = harvestCrop(farm, index)
    if (!result) { showNotice('还没成熟呢'); return }
    applyFarm(result.farm, result.stars)
    showNotice(`收获啦，+${result.stars} 星，+${result.feed} 饲料`)
  }

  return (
    <div className="app-shell farm-page">
      <header className="simple-topbar">
        <button className="icon-btn" onClick={onBack} aria-label="返回乐园首页">‹</button>
        <h2>我的农场</h2>
        <span className="star-pill small"><span className="star-icon">★</span>{save.stars}</span>
      </header>

      <main className="farm-main">
        <section className="farm-resources">
          <div className="res-chip"><span className="res-emoji">🌾</span><span>饲料</span><strong>{farm.feed}</strong></div>
          <div className="res-chip"><span className="res-emoji">💧</span><span>浇水</span><strong>{farm.water}</strong></div>
          <div className="res-chip"><span className="res-emoji"><EggIcon /></span><span>普通蛋</span><strong>{farm.commonEggs}</strong></div>
          <div className="res-chip"><span className="res-emoji"><EggIcon golden /></span><span>金蛋</span><strong>{farm.goldenEggs}</strong></div>
        </section>

        <p className="farm-intro">每玩一局就收获饲料和浇水次数，喂动物下蛋、种地收获，星星越滚越多</p>

        <div className="farm-tabs" role="tablist" aria-label="选择区域">
          <button role="tab" aria-selected={tab === 'pasture'} className={`farm-tab ${tab === 'pasture' ? 'active' : ''}`} onClick={() => setTab('pasture')}>
            🐔 牧场
          </button>
          <button role="tab" aria-selected={tab === 'field'} className={`farm-tab ${tab === 'field' ? 'active' : ''}`} onClick={() => setTab('field')}>
            🌱 农田
          </button>
        </div>

        {tab === 'pasture' ? (
          <section className="farm-panel">
            <div className="farm-scene">
              <PastureSceneArt />
              <div className="pasture-animals">
                {farm.animals.length === 0 ? (
                  <p className="farm-empty">牧场空空的，先买一只小动物吧</p>
                ) : (
                  farm.animals.map((a) => {
                    const def = animalDef(a.type)
                    const total = a.pendingCommon + a.pendingGolden
                    return (
                      <div key={a.uid} className="animal-card">
                        <AnimalArt type={a.type} grown={a.grown} anim={animUid === a.uid} />
                        <strong>{a.grown ? '大' : '小'}{def.name}</strong>
                        <div className="grow-track"><span style={{ width: `${Math.min(100, a.feedCount / def.growNeed * 100)}%` }} /></div>
                        <small>喂食 {Math.min(a.feedCount, def.growNeed)}/{def.growNeed}{a.grown ? ' 已长大' : ''}</small>
                        <div className="animal-actions">
                          <button className="mini-btn" onClick={() => handleFeed(a.uid)}>喂食 🌾</button>
                          {total > 0 && <button className="mini-btn collect" onClick={() => handleCollect(a.uid)}>收蛋 {total}</button>}
                        </div>
                      </div>
                    )
                  })
                )}
              </div>
            </div>

            <div className="farm-shop">
              <div className="farm-shop-head">
                <h3>买小动物</h3>
                <button className="text-btn" onClick={() => setBuyOpen(!buyOpen)}>{buyOpen ? '收起' : '打开商店'}</button>
              </div>
              {buyOpen && (
                <div className="animal-shop-grid">
                  {ANIMAL_DEFS.map((d) => (
                    <button key={d.id} className="animal-shop-tile" onClick={() => handleBuyAnimal(d.id)}>
                      <AnimalArt type={d.id} />
                      <strong>{d.name}</strong>
                      <small>{Math.round((d.commonRate + d.goldenRate) * 100)}% 下蛋 · 金蛋 {Math.round(d.goldenRate * 100)}%</small>
                      <span className="price">★ {d.price}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="egg-exchange">
              <h3>鸡蛋换星星</h3>
              <div className="exchange-row">
                <button className="exchange-btn" onClick={() => handleSell('common')}>
                  <EggIcon /><span>3 颗普通蛋 → ★ 5</span>
                </button>
                <button className="exchange-btn golden" onClick={() => handleSell('golden')}>
                  <EggIcon golden /><span>1 颗金蛋 → ★ 15</span>
                </button>
              </div>
            </div>
          </section>
        ) : (
          <section className="farm-panel">
            <div className="farm-scene field-scene">
              <FieldSceneArt />
            </div>
            <div className="field-grid">
              {farm.plots.slice(0, farm.landUnlocked).map((plot, i) => {
                const def = plot.crop ? cropDef(plot.crop) : null
                const stage = !plot.crop ? 0 : plot.ready ? 3 : plot.waterCount > 0 ? 2 : 1
                return (
                  <div key={i} className={`field-plot ${plot.ready ? 'ready' : ''}`}>
                    {plot.crop ? (
                      <>
                        <CropArt crop={plot.crop} stage={stage} />
                        <strong>{def?.name}</strong>
                        <small>浇水 {plot.waterCount}/{def?.waterNeed}</small>
                        {plot.ready ? (
                          <button className="mini-btn harvest" onClick={() => handleHarvest(i)}>收获 ✨</button>
                        ) : (
                          <button className="mini-btn" onClick={() => handleWater(i)}>浇水 💧</button>
                        )}
                      </>
                    ) : (
                      <>
                        <div className="plot-empty">空地</div>
                        <button className="mini-btn" onClick={() => setSeedCrop(seedCrop === i ? null : i)}>播种</button>
                        {seedCrop === i && (
                          <div className="seed-menu">
                            {CROP_DEFS.map((c) => (
                              <button key={c.id} onClick={() => handlePlant(i, c.id)}>
                                {c.name} <span>★{c.seedPrice} · 浇{c.waterNeed}次 · 收★{c.rewardStars}</span>
                              </button>
                            ))}
                          </div>
                        )}
                      </>
                    )}
                  </div>
                )
              })}
            </div>
            {farm.landUnlocked < MAX_LAND && (
              <button className="unland-btn" onClick={handleUnlockLand}>
                开垦新地块，需要 ★ {LAND_PRICES[farm.landUnlocked]}
              </button>
            )}
            <p className="farm-hint">作物要浇够次数才成熟，收获给星星和饲料，饲料拿去喂动物</p>
          </section>
        )}

        {notice && <div className="toast" role="status">{notice}</div>}
      </main>
    </div>
  )
}
