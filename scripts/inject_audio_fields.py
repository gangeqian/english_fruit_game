#!/usr/bin/env python3
"""给词库每条记录注入 audio 与 exampleAudio 字段（幂等，可重复运行）。"""
import os
import re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
VOCAB = os.path.join(ROOT, "src", "data", "vocab.ts")

src = open(VOCAB, encoding="utf-8").read()

# 幂等：若已注入则跳过
if "exampleAudio:" in src:
    print("已注入过，跳过")
else:
    # 在每条记录的 id: 'w_xxx', 后插入两个字段
    def repl(m):
        wid = m.group(1)
        return (
            f"id: '{wid}', audio: './audio/{wid}.mp3', "
            f"exampleAudio: './audio/{wid}_ex.mp3',"
        )

    new, n = re.subn(r"id: '(w_[a-z]+)',", repl, src)
    assert n == 300, f"期望注入 300 条，实际 {n} 条"
    open(VOCAB, "w", encoding="utf-8").write(new)
    print(f"已注入 {n} 条音频字段")
