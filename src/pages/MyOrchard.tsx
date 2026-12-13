import { useRef, useState } from 'react'
import type { DecorId, SaveData } from '../types'
import { EGG_COLLECTIBLES } from '../types'
import { buyDecor, placeDecor, removeDecor } from '../platform/rewards'
import { SHOP_ITEMS } from '../types'
import { DecorArt, OrchardSceneArt } from '../components/Art'
import { familiarCount } from '../learning/records'
import { ORCHARD_THEMES, isOrchardUnlocked } from '../data/orchards'

interface Props {
  save: SaveData
  onSave: (s: SaveData) => void
  onBack: () => void
}

export default function MyOrchard({ save, onSave, onBack }: Props) {
  const [picked, setPicked] = useState<DecorId | null>(null)
  const [spinning, setSpinning] = useState<number | null>(null)
  const [activeSlot, setActiveSlot] = useState<number | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  const familiar = familiarCount(save.records)
  // 当前查看的主题（本地展示状态，切换成功时写回存档）
  const [viewId, setViewId] = useState(() =>
    ORCHARD_THEMES.some((t) => t.id === save.activeOrchard && isOrchardUnlocked(t, familiar))
      ? save.activeOrchard
      : 0,
  )
  const [slide, setSlide] = useState<'left' | 'right' | null>(null)
  const touchXRef = useRef<number | null>(null)

  const unlockedIds = ORCHARD_THEMES.filter((t) => isOrchardUnlocked(t, familiar)).map((t) => t.id)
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
            <p className="scene-tip">
              {picked ? `点一个位置放下${allDecorNames[picked]}` : '在果园上左右滑动换果园，点装饰再点位置摆放'}
            </p>
            {notice && <div className="toast" role="status">{notice}</div>}
          </section>
          <div className="orchard-dots" aria-hidden="true">
            {ORCHARD_THEMES.map((t) => {
              const unlocked = isOrchardUnlocked(t, familiar)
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
          {save.inventory.length === 0 ? (
            <p className="empty-note">还没有装饰，去下面商店看看，或者完成一局领礼物</p>
          ) : (
            <div className="decor-grid">
              {save.inventory.map((id) => (
                <button
                  key={id}
                  className={`decor-tile ${picked === id ? 'picked' : ''}`}
                  draggable
                  onDragStart={(e) => e.dataTransfer.setData('text/plain', id)}
                  onClick={() => setPicked(picked === id ? null : id)}
                >
                  <DecorArt id={id} />
                  <strong>{allDecorNames[id]}</strong>
                </button>
              ))}
            </div>
          )}
        </section>

        <section className="shop-section">
          <h3>装饰商店</h3>
          <div className="shop-grid">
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

        <section className="collection-section">
          <h3>果园收藏图</h3>
          <p className="collection-progress">已熟悉 {familiar} 词，点已解锁的果园图就能去逛</p>
          <div className="collection-grid">
            {ORCHARD_THEMES.map((t) => {
              const unlocked = isOrchardUnlocked(t, familiar)
              return (
                <button
                  key={t.id}
                  className={`collection-card orchard-card ${unlocked ? 'unlocked' : ''} ${t.id === viewId ? 'current' : ''}`}
                  onClick={() => unlocked ? jumpTo(t.id) : showNotice(`熟悉 ${t.unlockAt} 个词就能解锁${t.name}`)}
                >
                  <div className="collection-art" aria-hidden="true">{unlocked ? t.badge : '🔒'}</div>
                  <strong>{t.name}</strong>
                  <small>{unlocked ? (t.id === viewId ? '正在逛' : '点我去逛') : `还差 ${Math.max(0, t.unlockAt - familiar)} 词`}</small>
                </button>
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
