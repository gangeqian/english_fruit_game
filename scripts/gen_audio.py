#!/usr/bin/env python3
"""用 Edge TTS 生成 360 词 + 360 例句的音频，内置到 public/audio。

用法：python3.12 scripts/gen_audio.py
生成文件：<id>.mp3（单词）、<id>_ex.mp3（例句）
"""
import asyncio
import os
import re
import sys

import edge_tts

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
VOCAB = os.path.join(ROOT, "src", "data", "vocab.ts")
OUT = os.path.join(ROOT, "public", "audio")
VOICE = "en-US-JennyNeural"
RATE = "-10%"  # 稍慢，适合儿童
CONCURRENCY = 6


def parse_vocab():
    src = open(VOCAB, encoding="utf-8").read()
    blocks = re.findall(r"\{\s*id: '([^']+)'[\s\S]*?example: (\"(?:[^\"\\]|\\.)*\"|'[^']*')", src)
    items = []
    for wid, ex in blocks:
        example = ex[1:-1].replace('\\"', '"').replace("\\'", "'")
        items.append((wid, example))
    return items


async def synth_one(sem, wid, text, path):
    if os.path.exists(path) and os.path.getsize(path) > 1000:
        return True
    async with sem:
        for attempt in range(3):
            try:
                comm = edge_tts.Communicate(text, VOICE, rate=RATE)
                await comm.save(path)
                if os.path.exists(path) and os.path.getsize(path) > 1000:
                    return True
            except Exception as e:  # noqa: BLE001
                if attempt == 2:
                    print(f"FAIL {wid} {path}: {e}", flush=True)
                await asyncio.sleep(1.5 * (attempt + 1))
    return False


async def main():
    items = parse_vocab()
    print(f"解析到 {len(items)} 条词条", flush=True)
    if len(items) != 360:
        print(f"警告：期望 360 条，实际 {len(items)} 条", flush=True)

    os.makedirs(OUT, exist_ok=True)
    sem = asyncio.Semaphore(CONCURRENCY)
    tasks = []
    for wid, example in items:
        tasks.append(("word", wid, wid, asyncio.create_task(synth_one(sem, wid, wid.replace("w_", ""), os.path.join(OUT, f"{wid}.mp3")))))
        # 例句文本单独存，稍后补
    # 单词先跑
    results = await asyncio.gather(*[t[3] for t in tasks])
    ok = sum(1 for r in results if r)
    print(f"单词音频：{ok}/{len(results)} 成功", flush=True)

    # 例句（避免撇号等字符问题，直接用完整文本）
    tasks2 = []
    for wid, example in items:
        tasks2.append(asyncio.create_task(synth_one(sem, wid, example, os.path.join(OUT, f"{wid}_ex.mp3"))))
    results2 = await asyncio.gather(*tasks2)
    ok2 = sum(1 for r in results2 if r)
    print(f"例句音频：{ok2}/{len(results2)} 成功", flush=True)

    if ok != len(results) or ok2 != len(results2):
        print("存在失败项，请重跑本脚本（会跳过已生成的文件）", flush=True)
        sys.exit(1)


if __name__ == "__main__":
    asyncio.run(main())
