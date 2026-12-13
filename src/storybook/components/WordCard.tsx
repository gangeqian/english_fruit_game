import type { StoryWord } from '../types'
import { playWord } from '../../learning/speech'

interface Props {
  word: StoryWord
  onClose: () => void
}

/** 点词词卡：英文、音标、中文、例句、发音按钮 */
export default function WordCard({ word, onClose }: Props) {
  const speak = () => {
    // 复用现有发音服务：优先内置单词音频，失败回退语音合成
    playWord({
      id: `story_${word.en}`,
      en: word.en,
      zh: word.zh,
      meaning: word.zh,
      example: word.example,
      exampleZh: word.exampleZh,
      hint: '',
      category: '生活、学校与故事常见名词',
      level: 'basic',
    })
  }

  return (
    <div className="drawer-mask" onClick={onClose} role="presentation">
      <div className="word-drawer story-word-card" onClick={(e) => e.stopPropagation()} role="dialog" aria-label={`单词 ${word.en}`}>
        <button className="drawer-close" onClick={onClose} aria-label="关闭词卡">×</button>
        <span className="drawer-category">点词查词 · 绘本生词</span>
        <h3>{word.en}</h3>
        {word.ipa && <p className="story-ipa">/{word.ipa.replace(/^\/|\/$/g, '')}/</p>}
        <p className="drawer-meaning">{word.zh}</p>
        <div className="drawer-actions">
          <button className="soft-btn" onClick={speak}>🔊 听发音</button>
          <button className="soft-btn quiet" onClick={onClose}>知道了</button>
        </div>
        <div className="drawer-example">
          <strong>例句</strong>
          <p>{word.example}</p>
          <p className="story-example-zh">{word.exampleZh}</p>
        </div>
      </div>
    </div>
  )
}
