#!/usr/bin/env python3
"""用 Edge TTS 为绘本全部去重句子生成内置 MP3，并生成句子→音频映射表。

前置：先跑 node_modules/.bin/vite-node scripts/dump_story_sentences.ts > /tmp/story_sentences.json
用法：/tmp/ttsvenv/bin/python scripts/gen_story_audio.py
输出：
  public/audio/story/s_0000.mp3 ...
  src/storybook/data/storyAudioMap.ts  （STORY_SENTENCE_AUDIO: 句子 -> ./audio/story/s_XXXX.mp3）
"""
import asyncio
import json
import os
import sys

import edge_tts

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SENTENCES_JSON = "/tmp/story_sentences.json"
OUT = os.path.join(ROOT, "public", "audio", "story")
MAP_TS = os.path.join(ROOT, "src", "storybook", "data", "storyAudioMap.ts")
VOICE = "en-US-JennyNeural"
RATE = "-5%"
CONCURRENCY = 8


def sentence_key(text: str) -> str:
    """生成稳定短哈希，作为文件名，避免特殊字符与超长文件名。"""
    import hashlib
    return hashlib.md5(text.encode("utf-8")).hexdigest()[:12]


async def synth_one(sem, idx, text, path):
    if os.path.exists(path) and os.path.getsize(path) > 800:
        return True
    async with sem:
        for attempt in range(4):
            try:
                comm = edge_tts.Communicate(text, VOICE, rate=RATE)
                await comm.save(path)
                if os.path.exists(path) and os.path.getsize(path) > 800:
                    return True
            except Exception as e:  # noqa: BLE001
                if attempt == 3:
                    print(f"FAIL [{idx}] {text[:40]}: {e}", flush=True)
                await asyncio.sleep(1.5 * (attempt + 1))
    return False


async def main():
    sentences = json.load(open(SENTENCES_JSON, encoding="utf-8"))
    print(f"绘本去重句子：{len(sentences)} 条", flush=True)
    os.makedirs(OUT, exist_ok=True)
    sem = asyncio.Semaphore(CONCURRENCY)
    tasks = []
    for i, text in enumerate(sentences):
        name = f"s_{i:04d}_{sentence_key(text)}.mp3"
        path = os.path.join(OUT, name)
        tasks.append(asyncio.create_task(synth_one(sem, i, text, path)))
    results = await asyncio.gather(*tasks)
    ok = sum(1 for r in results if r)
    print(f"音频生成：{ok}/{len(results)} 成功", flush=True)
    if ok != len(results):
        print("存在失败项，请重跑（会跳过已生成文件）", flush=True)
        sys.exit(1)

    # 写映射表：句子原文 -> 相对音频路径
    mapping = {}
    for i, text in enumerate(sentences):
        name = f"s_{i:04d}_{sentence_key(text)}.mp3"
        mapping[text] = f"./audio/story/{name}"
    lines = [
        "/** 绘本句子内置音频映射：句子原文 -> 相对音频路径。由 scripts/gen_story_audio.py 生成，勿手改。 */",
        "export const STORY_SENTENCE_AUDIO: Record<string, string> = {",
    ]
    for text, url in mapping.items():
        lines.append(f"  {json.dumps(text, ensure_ascii=False)}: {json.dumps(url)},")
    lines.append("}")
    with open(MAP_TS, "w", encoding="utf-8") as f:
        f.write("\n".join(lines) + "\n")
    print(f"映射表已写入：{MAP_TS}（{len(mapping)} 条）", flush=True)


if __name__ == "__main__":
    asyncio.run(main())
