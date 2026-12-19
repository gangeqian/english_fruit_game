import { useRef, useState } from 'react'
import type { DecorId, FruitTreeId, SaveData } from '../types'
import { EGG_COLLECTIBLES } from '../types'
import {
  buyDecor, buyFruitTree, placeDecor, plantTree, removeDecor, removeTree, unlockOrchardByStars,
} from '../platform/rewards'
import { FRUIT_TREES, SHOP_ITEMS } from '../types'
import { DecorArt, OrchardSceneArt } from '../components/Art'
import { FruitTreeArt } from '../components/ZooArt'
import { familiarCount } from '../learning/records'
import { ORCHARD_THEMES, isOrchardUnlocked } from '../data/orchards'

interface Props {
  save: SaveData
  onSave: (s: SaveData) => void
  onBack: () => void
}

export default function MyOrchard({ save, onSave, onBack }: Props) {
  const [picked, setPicked] = useState<DecorId | null>(null)
  const [pickedTree, setPickedTree] = useState<FruitTreeId | null>(null)
  const [spinning, setSpinning] = useState<number | null>(null)
  const [activeSlot, setActiveSlot] = useState<number | null>(null)
  const [activeTreeSlot, setActiveTreeSlot] = useState<number | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  const familiar = familiarCount(save.records)
  // 当前查看的主题（本地展示状态，切换成功时写回存档）
  const isUnlocked = (t: (typeof ORCHARD_THEMES)[number]) =>
    isOrchardUnlocked(t, familiar) || save.starUnlockedOrchards.includes(t.id)

  const [viewId, setViewId] = useState(() =>
    ORCHARD_THEMES.some((t) => t.id === save.activeOrchard && (isOrchardUnlocked(t, familiar) || save.starUnlockedOrchards.includes(t.id)))
      ? save.activeOrchard
      : 0,
  )
  const [slide, setSlide] = useState<'left' | 'right' | null>(null)
  const touchXRef = useRef<number | null>(null)

  const unlockedIds = ORCHARD_THEMES.filter(isUnlocked).map((t) => t.id)
  const currentIndex = Math.max(0, unlockedIds.indexOf(viewId))

  const switchTo = (dir: -1 | 1) => {
    const nextIndex = currentIndex + dir
    if (nextIndex < 0 || nextIndex >= unlockedIds.length) {
      if (nextIndex < 0) showNotice('这已经是第一个果园啦')
      else showNotice('后面还有果园，继续熟悉更多词就能解锁')
      return
    }
    const targetId = unlockedIds[nextIndex]
    setSlide(dir === 1 ? 'left' : 'right')
    setViewId(targetId)
    onSave({ ...save, activeOrchard: targetId })
    window.setTimeout(() => setSlide(null), 260)
  }

  const jumpTo = (id: number) => {
    if (!unlockedIds.includes(id)) return
    setViewId(id)
    setSlide(null)
    onSave({ ...save, activeOrchard: id })
  }

  const onTouchStart = (e: React.TouchEvent) => { touchXRef.current = e.touches[0].clientX }
  const onTouchEnd = (e: React.TouchEvent) => {
    const startX = touchXRef.current
    touchXRef.current = null
    if (startX === null) return
    const dx = e.changedTouches[0].clientX - startX
    if (Math.abs(dx) > 40) switchTo(dx < 0 ? 1 : -1)
  }

  const allDecorNames: Record<DecorId, string> = {
    windmill: '风车',
    flag: '小旗子',
    woodsign: '木牌',
    flowerpot: '花盆',
    flowerbed: '花丛',
    fence: '围栏',
    picnic: '野餐垫',
    swing: '秋千',
    fruittree: '小果树',
    table: '小圆桌',
    chair: '小椅子',
    bench: '长椅',
    lamp: '路灯',
    pond: '小池塘',
    mailbox: '小邮箱',
    stool: '小板凳',
    squaretable: '小方桌',
    butterfly: '小蝴蝶',
    bird: '小鸟',
    bunny: '小白兔',
    squirrel: '小松鼠',
    parasol: '遮阳伞',
    birdhouse: '小鸟屋',
    cat: '小猫咪',
    rocker: '摇摇椅',
    puppy: '小狗狗',
    chick: '小鸡',
    duckling: '小鸭',
    frog: '小青蛙',
    bee: '小蜜蜂',
    sunflower: '向日葵',
    mushroom: '小蘑菇',
    cactus: '仙人掌',
    beehive: '小蜂巢',
    wagon: '小木车',
    well: '小水井',
    scarecrow: '稻草人',
    balloon: '气球',
  }

  const showNotice = (text: string) => {
    setNotice(text)
    window.setTimeout(() => setNotice(null), 1800)
  }

  const handleSlot = (slot: number) => {
    if (picked) {
      onSave(placeDecor(save, picked, slot))
      setPicked(null)
      showNotice(`${allDecorNames[picked]} 摆好了`)
      return
    }
    const placed = save.placements[slot]
    if (placed === 'windmill') {
      setSpinning(slot)
      window.setTimeout(() => setSpinning(null), 1200)
    } else {
      setActiveSlot((cur) => (cur === slot ? null : slot))
    }
  }

  const handleDrop = (e: React.DragEvent, slot: number) => {
    e.preventDefault()
    const id = e.dataTransfer.getData('text/plain') as DecorId
    if (!id) return
    onSave(placeDecor(save, id, slot))
    setPicked(null)
  }

  const handleBuy = (id: DecorId) => {
    const next = buyDecor(save, id)
    if (next === save) {
      showNotice(save.stars < (SHOP_ITEMS.find((i) => i.id === id)?.price ?? 0)
        ? '星星还不够，再去玩一局吧'
        : '这件已经有过啦')
      return
    }
    onSave(next)
    showNotice('买好了，放进库存啦')
  }

  const handleBuyTree = (id: FruitTreeId) => {
    const def = FRUIT_TREES.find((t) => t.id === id)!
    const next = buyFruitTree(save, id)
    if (next === save) {
      showNotice(save.stars < def.price ? '星星还不够，再去玩一局吧' : '购买失败')
      return
    }
    onSave(next)
    showNotice(`${def.name} 买好了，点一个树坑种下`)
  }

  const handleTreeSlot = (slot: number) => {
    if (pickedTree) {
      onSave(plantTree(save, pickedTree, slot))
      setPickedTree(null)
      showNotice(`${FRUIT_TREES.find((t) => t.id === pickedTree)!.name} 种好啦`)
      return
    }
    if (save.treePlacements[slot]) {
      setActiveTreeSlot((cur) => (cur === slot ? null : slot))
    }
  }

  const handleUnlockOrchard = (id: number) => {
    const theme = ORCHARD_THEMES.find((t) => t.id === id)
    if (!theme || isUnlocked(theme)) return
    if (save.stars < theme.starPrice) {
      showNotice(`还差 ${theme.starPrice - save.stars} 颗星星`)
      return
    }
    const next = unlockOrchardByStars(save, id, theme.starPrice)
    if (next === save) { showNotice('解锁失败，再试一次'); return }
    onSave(next)
    showNotice(`${theme.name} 解锁啦，现在可以去逛`)
  }

  const currentTheme = ORCHARD_THEMES.find((t) => t.id === viewId) ?? ORCHARD_THEMES[0]

  return (
    <div className="app-shell orchard-page">
      <header className="simple-topbar">
        <button className="icon-btn" onClick={onBack} aria-label="返回乐园首页">‹</button>
        <h2>我的果园</h2>
        <span className="star-pill small"><span className="star-icon">★</span>{save.stars}</span>
      </header>

      <main className="orchard-main">
        <section className="orchard-scene-wrap">
          <div className="orchard-hud">
            <button className="orchard-arrow" onClick={() => switchTo(-1)} aria-label="上一个果园">‹</button>
            <div className="orchard-title">
              <span className="orchard-badge">{currentTheme.badge}</span>
              <strong>{currentTheme.name}</strong>
              <small>{currentIndex + 1} / {unlockedIds.length}</small>
            </div>
            <button className="orchard-arrow" onClick={() => switchTo(1)} aria-label="下一个果园">›</button>
          </div>
          <section
            className={`orchard-scene ${slide ? `slide-${slide}` : ''}`}
            onTouchStart={onTouchStart}
            onTouchEnd={onTouchEnd}
          >
            <OrchardSceneArt themeId={viewId} />
            <div className="scene-ground">
              {save.placements.map((item, i) => (
                <div
                  key={i}
                  className={`decor-slot ${picked ? 'ready' : ''}`}
                  onClick={() => handleSlot(i)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => handleDrop(e, i)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleSlot(i)
                  }}
                  aria-label={item ? `摆放位 ${i + 1}，${allDecorNames[item]}` : `空摆放位 ${i + 1}`}
                >
                  {item ? (
                    <>
                      <DecorArt id={item} spinning={spinning === i} />
                      {activeSlot === i && (
                        <button
                          className="slot-remove"
                          onClick={(e) => {
                            e.stopPropagation()
                            onSave(removeDecor(save, i))
                            setActiveSlot(null)
                          }}
                          aria-label={`收起${allDecorNames[item]}`}
                        >
                          收起
                        </button>
                      )}
                    </>
                  ) : (
                    <span className="slot-plus" aria-hidden="true" />
                  )}
                </div>
              ))}
            </div>
            <div className="tree-pits">
              {save.treePlacements.map((tree, i) => (
                <div
                  key={i}
                  className={`tree-pit ${pickedTree ? 'ready' : ''} ${tree ? 'planted' : ''}`}
                  onClick={() => handleTreeSlot(i)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => { if (e.key === 'Enter') handleTreeSlot(i) }}
                  aria-label={tree ? `树坑 ${i + 1}，${FRUIT_TREES.find((t) => t.id === tree)!.name}` : `空树坑 ${i + 1}`}
                >
                  {tree ? (
                    <>
                      <FruitTreeArt tree={tree} />
                      {activeTreeSlot === i && (
                        <button
                          className="slot-remove"
                          onClick={(e) => {
                            e.stopPropagation()
                            onSave(removeTree(save, i))
                            setActiveTreeSlot(null)
                          }}
                          aria-label="挖掉这棵树"
                        >挖掉</button>
                      )}
                    </>
                  ) : (
                    <span className="pit-mark" aria-hidden="true">✚</span>
                  )}
                </div>
              ))}
            </div>
            <p className="scene-tip">
              {pickedTree
                ? `点一个树坑种下${FRUIT_TREES.find((t) => t.id === pickedTree)!.name}`
                : picked
                  ? `点一个位置放下${allDecorNames[picked]}`
                  : '左右滑动换果园 · 点装饰或果树再点位置摆放'}
            </p>
            {notice && <div className="toast" role="status">{notice}</div>}
          </section>
          <div className="orchard-dots" aria-hidden="true">
            {ORCHARD_THEMES.map((t) => {
              const unlocked = isUnlocked(t)
              return (
                <span
                  key={t.id}
                  className={`orchard-dot ${t.id === viewId ? 'on' : ''} ${unlocked ? '' : 'locked'}`}
                />
              )
            })}
          </div>
        </section>

        <section className="inventory-section">
          <h3>我的库存</h3>
          {save.inventory.length === 0 && save.treeInventory.length === 0 ? (
            <p className="empty-note">还没有装饰和果树，去下面商店看看，或者完成一局领礼物</p>
          ) : (
            <>
              {save.inventory.length > 0 && (
                <div className="decor-grid">
                  {save.inventory.map((id) => (
                    <button
                      key={id}
                      className={`decor-tile ${picked === id ? 'picked' : ''}`}
                      draggable
                      onDragStart={(e) => e.dataTransfer.setData('text/plain', id)}
                      onClick={() => { setPicked(picked === id ? null : id); setPickedTree(null) }}
                    >
                      <DecorArt id={id} />
                      <strong>{allDecorNames[id]}</strong>
                    </button>
                  ))}
                </div>
              )}
              {save.treeInventory.length > 0 && (
                <div className="decor-grid tree-inventory">
                  {save.treeInventory.map((tree, i) => (
                    <button
                      key={`${tree}-${i}`}
                      className={`decor-tile ${pickedTree === tree ? 'picked' : ''}`}
                      onClick={() => { setPickedTree(pickedTree === tree ? null : tree); setPicked(null) }}
                    >
                      <FruitTreeArt tree={tree} />
                      <strong>{FRUIT_TREES.find((t) => t.id === tree)!.name}</strong>
                    </button>
                  ))}
                </div>
              )}
            </>
          )}
        </section>

        <section className="shop-section">
          <div className="section-row-head">
            <h3>装饰商店</h3>
            <span className="swipe-cue">左右滑动看全部 ›</span>
          </div>
          <div className="shop-scroll">
            {SHOP_ITEMS.map((item) => {
              const owned = [...save.inventory, ...save.placements.filter(Boolean)].includes(item.id)
              return (
                <button
                  key={item.id}
                  className={`shop-tile ${owned ? 'owned' : ''}`}
                  onClick={() => handleBuy(item.id)}
                  disabled={owned}
                >
                  <DecorArt id={item.id} />
                  <strong>{item.name}</strong>
                  <span className="price">{owned ? '已拥有' : `★ ${item.price}`}</span>
                </button>
              )
            })}
          </div>
        </section>

        <section className="shop-section fruit-shop-section">
          <div className="section-row-head">
            <h3>果树商店</h3>
            <span className="swipe-cue">左右滑动看全部 ›</span>
          </div>
          <div className="shop-scroll">
            {FRUIT_TREES.map((item) => (
              <button
                key={item.id}
                className={`shop-tile ${save.stars < item.price ? 'poor' : ''}`}
                onClick={() => handleBuyTree(item.id)}
              >
                <FruitTreeArt tree={item.id} />
                <strong>{item.name}</strong>
                <span className="price">★ {item.price}</span>
              </button>
            ))}
          </div>
          <p className="fact-tip">买下的果树点上面树坑种下，能随时挖掉换别的</p>
        </section>

        <section className="collection-section">
          <div className="section-row-head">
            <h3>果园收藏图</h3>
            <span className="swipe-cue">左右滑动看全部 ›</span>
          </div>
          <p className="collection-progress">已熟悉 {familiar} 词，攒够星星也能提前解锁新果园</p>
          <div className="orchard-scroll">
            {ORCHARD_THEMES.map((t) => {
              const unlocked = isUnlocked(t)
              const byWord = isOrchardUnlocked(t, familiar)
              const canBuy = !byWord && t.starPrice > 0
              return (
                <div
                  key={t.id}
                  className={`collection-card orchard-card ${unlocked ? 'unlocked' : ''} ${t.id === viewId ? 'current' : ''}`}
                >
                  <button
                    className="orchard-card-main"
                    onClick={() => unlocked ? jumpTo(t.id) : showNotice(canBuy ? `熟悉 ${t.unlockAt} 词，或花 ★${t.starPrice} 解锁${t.name}` : `熟悉 ${t.unlockAt} 个词就能解锁${t.name}`)}
                  >
                    <div className="collection-art" aria-hidden="true">{unlocked ? t.badge : '🔒'}</div>
                    <strong>{t.name}</strong>
                    <small>{unlocked ? (t.id === viewId ? '正在逛' : '点我去逛') : `还差 ${Math.max(0, t.unlockAt - familiar)} 词`}</small>
                  </button>
                  {!unlocked && canBuy && (
                    <button
                      className={`orchard-unlock-btn ${save.stars < t.starPrice ? 'poor' : ''}`}
                      onClick={() => handleUnlockOrchard(t.id)}
                    >
                      ★ {t.starPrice} 解锁
                    </button>
                  )}
                </div>
              )
            })}
            {EGG_COLLECTIBLES.map((name, i) => (
              <div
                key={name}
                className={`collection-card ${save.eggUnlocked > i ? 'unlocked' : ''}`}
              >
                <div className="collection-art" aria-hidden="true">{save.eggUnlocked > i ? '🥚' : '🔒'}</div>
                <strong>{name}</strong>
                <small>{save.eggUnlocked > i ? '已解锁' : '划开彩蛋果子'}</small>
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  )
}
