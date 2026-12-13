/**
 * 导出绘本全部去重句子为 JSON，供 gen_story_audio.py 生成内置音频。
 * 必须与运行时使用同一套 STORY_BOOKS / splitSentences，保证句子一一对应。
 * 用法：node_modules/.bin/vite-node scripts/dump_story_sentences.ts
 */
import { STORY_BOOKS } from '../src/storybook/data/books'

const sentences = Array.from(new Set(STORY_BOOKS.flatMap((b) => b.sentences)))
process.stdout.write(JSON.stringify(sentences))
