import { useRef, useState } from 'react'
import type { SaveData, ZooAnimalId, ZooHabitat } from '../types'
import { ZOO_ANIMALS, ZOO_HABITATS } from '../types'
import {
  buyZooAnimal, feedZooAnimal, photoZooAnimal, zooAnimalDef, zooFeed, zooOf,
} from '../zoo/logic'
import { HabitatArt, ZooAnimalArt } from '../components/ZooArt'

interface Props {
  save: SaveData
  onSave: (s: SaveData) => void
  onBack: () => void
}

export default function MyZoo({ save, onSave, onBack }: Props) {
  const [habitatId, setHabitatId] = useState<ZooHabitat>('grassland')
  const [notice, setNotice] = useState<string | null>(null)
  const [fedUid, setFedUid] = useState<string | null>(null)
  const touchXRef = useRef<number | null>(null)

  const zoo = zooOf(save)
  const feed = zooFeed(save)
  const habitatIndex = ZOO_HABITATS.findIndex((h) => h.id === habitatId)
  const habitat = ZOO_HABITATS[habitatIndex] ?? ZOO_HABITATS[0]
  const animalsHere = zoo.animals.filter((a) => zooAnimalDef(a.type).habitat === habitatId)

  const showNotice = (text: string) => {
    setNotice(text)
    window.setTimeout(() => setNotice(null), 1800)
  }

  const switchHabitat = (dir: -1 | 1) => {
    const next = habitatIndex + dir
    if (next < 0 || next >= ZOO_HABITATS.length) {
      showNotice(dir < 0 ? '这是第一个展区啦' : '后面还有展区，继续滑一滑')
      return
    }
    setHabitatId(ZOO_HABITATS[next].id)
  }

  const onTouchStart = (e: React.TouchEvent) => { touchXRef.current = e.touches[0].clientX }
  const onTouchEnd = (e: React.TouchEvent) => {
    const startX = touchXRef.current
    touchXRef.current = null
    if (startX === null) return
    const dx = e.changedTouches[0].clientX - startX
    if (Math.abs(dx) > 40) switchHabitat(dx < 0 ? 1 : -1)
  }

  const handleBuy = (id: ZooAnimalId) => {
    const def = zooAnimalDef(id)
    const next = buyZooAnimal(save, id)
    if (next === save) {
      showNotice(save.stars < def.price ? '星星还不够，再去玩一局吧' : '购买失败')
      return
    }
    onSave(next)
    setHabitatId(def.habitat)
    showNotice(`${def.name} 来啦，住进了${ZOO_HABITATS.find((h) => h.id === def.habitat)!.name}`)
  }

  const handleFeed = (uid: string) => {
    if (feed < 1) { showNotice('饲料不够啦，去农场攒一些，玩一局就有'); return }
    const next = feedZooAnimal(save, uid)
    if (next === save) { showNotice('它已经吃饱啦'); return }
    onSave(next)
    setFedUid(uid)
    window.setTimeout(() => setFedUid(null), 600)
    showNotice('喂得好开心，亲密度 +1')
  }

  const handlePhoto = (uid: string) => {
    const next = photoZooAnimal(save, uid)
    if (next === save) { showNotice('亲密度满了才能合影哦'); return }
    onSave(next)
    showNotice('合影留念，得到 10 颗星星')
  }

  return (
    <div className="app-shell zoo-page">
      <header className="simple-topbar">
        <button className="icon-btn" onClick={onBack} aria-label="返回乐园首页">‹</button>
        <h2>我的动物园</h2>
        <span className="star-pill small"><span className="star-icon">★</span>{save.stars}</span>
      </header>

      <main className="zoo-main">
        <div className="zoo-resources">
          <div className="res-chip"><span className="res-emoji">★</span><strong>{save.stars}</strong><span>星星</span></div>
          <div className="res-chip"><span className="res-emoji">🌾</span><strong>{feed}</strong><span>饲料</span></div>
          <div className="res-chip"><span className="res-emoji">🦒</span><strong>{zoo.animals.length}</strong><span>动物</span></div>
        </div>

        <div className="zoo-tabs">
          {ZOO_HABITATS.map((h) => (
            <button
              key={h.id}
              className={`zoo-tab ${h.id === habitatId ? 'active' : ''}`}
              onClick={() => setHabitatId(h.id)}
            >
              <span>{h.badge}</span>{h.name}
            </button>
          ))}
        </div>

        <section
          className="zoo-exhibit"
          onTouchStart={onTouchStart}
          onTouchEnd={onTouchEnd}
        >
          <button className="orchard-arrow" onClick={() => switchHabitat(-1)} aria-label="上一个展区">‹</button>
          <div className="zoo-exhibit-inner">
            <HabitatArt habitat={habitatId} />
            <div className="zoo-exhibit-head">
              <strong>{habitat.badge} {habitat.name}</strong>
              <small>{animalsHere.length} 只动物 · 左右滑动换展区</small>
            </div>
            <div className="zoo-animals">
              {animalsHere.length === 0 ? (
                <p className="zoo-empty">这个展区还空着，去下面商店接一只动物回来吧</p>
              ) : animalsHere.map((a, i) => {
                const def = zooAnimalDef(a.type)
                const full = a.affection >= 10
                return (
                  <div
                    key={a.uid}
                    className={`zoo-animal ${fedUid === a.uid ? 'just-fed' : ''}`}
                    style={{ animationDelay: `${(i % 4) * 0.7}s` }}
                  >
                    <div className="zoo-animal-name">{def.name}{full && <span className="full-badge">可合影</span>}</div>
                    <ZooAnimalArt type={a.type} />
                    <div className="affection-track"><span style={{ width: `${a.affection * 10}%` }} /></div>
                    <div className="zoo-animal-actions">
                      <button className="mini-btn" onClick={() => handleFeed(a.uid)} disabled={full}>喂食</button>
                      <button className={`mini-btn ${full ? 'collect' : ''}`} onClick={() => handlePhoto(a.uid)} disabled={!full}>合影</button>
                    </div>
                  </div>
                )
              })}
            </div>
            {notice && <div className="toast" role="status">{notice}</div>}
          </div>
          <button className="orchard-arrow" onClick={() => switchHabitat(1)} aria-label="下一个展区">›</button>
        </section>

        <section className="zoo-shop-section">
          <div className="section-row-head">
            <h3>动物商店</h3>
            <span className="swipe-cue">左右滑动看全部 ›</span>
          </div>
          <div className="shop-scroll">
            {ZOO_ANIMALS.map((item) => (
              <button
                key={item.id}
                className={`shop-tile ${save.stars < item.price ? 'poor' : ''}`}
                onClick={() => handleBuy(item.id)}
              >
                <ZooAnimalArt type={item.id} />
                <strong>{item.name}</strong>
                <span className="price">★ {item.price}</span>
              </button>
            ))}
          </div>
          <p className="fact-tip">
            {ZOO_ANIMALS.find((a) => a.habitat === habitatId)?.fact ?? '买一只动物，它就会住进对应展区'}
          </p>
        </section>
      </main>
    </div>
  )
}
