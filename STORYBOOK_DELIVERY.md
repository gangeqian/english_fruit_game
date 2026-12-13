# English Fruit Game · 英语绘本奇幻世界 — 交付报告

## 一、仓库检查与基线

| 项目 | 结果 |
|---|---|
| 拉取分支 | `master` |
| 最新 commit | `9f6aa1510ce08cfda3d4a57e423914d0461151e9`（`chore: 忽略 .cloudstudio 本地配置文件`） |
| 开始前工作区 | 干净，无用户原有修改 |
| 依赖安装 | 基线锁文件使用 `http://` 腾讯镜像源，被 npm 的 `EALLOWREMOTE` 拦截；用 `--registry=https://mirrors.tencent.com/npm/ --replace-registry-host=always` 解决，未改动锁文件 |
| 基线测试 | `npm test`：40 个测试全部通过（logic 27 + vocab 13） |
| 基线构建 | `npm run build`：成功 |

## 二、架构分析与复用清单

- 技术栈：React 18 + TypeScript + Vite 5 + Vitest（node 环境）。
- 复用项：
  - `save.stars` 作为统一金币账户（不另建货币系统）；
  - `platform/storage.ts` 的版本化迁移 `migrateSave`（v3 → v4）；
  - `learning/speech.ts` 发音能力与内置 MP3 回退；
  - `components/Art.tsx` 本地 SVG 风格；
  - `settleRound` 的幂等模式（`settledRounds`）。
- 新增：`src/storybook/`（data / logic / services / components）+ `storybook.css`。

## 三、新增与修改文件

新增（绘本模块）：
- `src/storybook/types.ts`、`storybook.css`、`StorybookApp.tsx`
- `src/storybook/data/books.ts`（40 本原创绘本）、`levels.ts`（8 区配置）
- `src/storybook/logic/metrics.ts`、`save.ts`、`progress.ts`、`rewards.ts`
- `src/storybook/services/idb.ts`、`recorder.ts`、`storyAudio.ts`
- `src/storybook/components/`：StoryScene、StoryReader、WordCard、RecordingPanel、StoryQuiz、ExplorationPanel、StoryExtras、ParentCenter
- `tests/storybook-content.test.ts`、`tests/storybook-logic.test.ts`

修改（接入现有系统）：
- `src/types.ts`：`SaveData` 新增可选 `storybook` 子存档；
- `src/platform/storage.ts`：存档版本 v3 → v4，迁移时补齐绘本子存档、不重置旧进度；
- `src/App.tsx`、`src/pages/Home.tsx`：新增 `storybook` 视图与首页入口；
- `src/styles.css`、`index.html`、`src/version.ts`（v2.0.0）。

## 四、40 本绘本完成情况

| 级别 | 区域 | 完成 | 状态 |
|---|---|---|---|
| AA | 果园小镇 Fruit Town | 5 | 完整实现 |
| A | 动物森林 Animal Forest | 5 | 完整实现 |
| B | 海洋王国 Ocean World | 5 | 完整实现 |
| C | 奇妙农场 Magic Farm | 5 | 完整实现 |
| D | 恐龙山谷 Dinosaur Valley | 5 | 完整实现 |
| E | 糖果王国 Candy Kingdom | 5 | 完整实现 |
| F | 太空探险 Space Adventure | 5 | 完整实现 |
| G | 童话城堡 Fairy Castle | 5 | 完整实现 |

- 每本均含：完整原创英文故事、分页、逐句文本、目标词汇与例句、学习目标、本地 SVG 场景（≥4 可交互热区）、自动计算的难度指标、恰好 3 道理解题与答案解析。
- 难度递进经测试校验：平均词数与生词量逐级严格递增；句长 AA→E 明显增长、D 之后高位趋稳并以句型复杂度继续体现难度提升。**这些指标仅为内部参考，不代表 Lexile / CEFR 等国际认证。**

## 五、功能实现状态

| 功能 | 状态 | 说明 |
|---|---|---|
| 世界地图 / 8 区 / 40 本入口 | ✅ | 每区显示完成度 |
| 分页阅读、上一页/下一页/进度/重读 | ✅ | — |
| 点句播放 + 同步高亮 | ✅ | 复用 Web Speech Synthesis，可用时优先家长自定义 MP3 |
| 单句 / 单句循环 / 整篇连读 | ✅ | 自动翻页跟读 |
| 语速 0.75x / 1x / 1.25x / 1.5x | ✅ | 底层不支持时回退 |
| 点词词卡（英文/音标/中文/例句/发音） | ✅ | 点目标词与场景热区均可 |
| 场景热区（≥4/页）+ 中文释义 + 发音 | ✅ | 本地 SVG + emoji 绘制，热区 ≥62px |
| 麦克风录音（权限/开始/停止/回放/重录/删除） | ✅ | MediaRecorder MIME 兼容、HTTPS 校验、拒绝提示；Blob 存 IndexedDB |
| 录音按绘本归档 + 家长中心清单/导出/删除 | ✅ | 元数据在存档，音频在 IndexedDB |
| 家长自定义 MP3（整篇/单句上传、试听、替换、恢复默认） | ✅ | — |
| 每本 3 题测评 + 星级 + 结果/解析 + 重学 | ✅ | 3/2/1/0 星规则 |
| 金币与幂等 | ✅ | 复用 `stars`；星级只补差额、录音每本一次、首通券一次 |
| 探索机会 / 自选地点 / 每地点一次 / 刷新保留 | ✅ | — |
| 稀有度权重 55/27/13/5 + 保底 | ✅ | 集中配置 `RARITY_WEIGHTS`、`PITY_THRESHOLD` |
| 动物图鉴 / 重复转金币 | ✅ | — |
| 区域勋章 / 专属动物 / 全三星闪耀奖励 | ✅ | 幂等领取 |
| 成就（1/10/20/30/40 本、40 本三星、动物收藏） | ✅ | — |
| 存档版本化迁移 + 异常数据恢复 | ✅ | v4，旧存档零丢失 |
| 移动端触控与响应式 | ✅ | 420px 视口浏览器验证通过 |
| 自动口语评分 | ❌ | **未实现**，文档要求不得宣称，故未提供 |

## 六、命令、测试与构建

- `npm test`：**60 个测试全部通过**（原 40 + 新增 20），4 个测试文件。
  - 内容完整性 7 项：数量、原创性、题目、场景热区、目标词、难度递进、区间。
  - 逻辑 13 项：星级、金币幂等、录音奖励、探索限制/保底/终极、迁移、区域成就、图鉴成就。
- `npm run build`：成功，68 模块，无警告；产物 `dist/assets/index-*.js`（393 kB / gzip 134 kB）、CSS 37.5 kB。
- 浏览器端到端验证（Chromium headless，420×860）：
  - 首页 → 绘本世界（8 区）→ AA（5 本）→ 阅读器（4 热区/页、点词卡）→ 3 题测评 → 星级与存档（v4、金币、探索券）→ 探索奖励 → 刷新后状态保留；**全程无控制台错误**。
  - 回归：果园削削乐、听音消消乐、我的果园仍正常，无控制台错误。
  - 截图保存在 `screenshots/`（01–08）。

## 七、尚未完成 / 已知限制 / 下一步

1. **句子级内置音频**：40 本书的句子朗读依赖设备语音合成（Web Speech），内置 MP3 仅覆盖原有词库单词；家长可逐句/整篇上传自定义 MP3 弥补。
2. **录音环境限制**：需 HTTPS 或 localhost 且浏览器支持 MediaRecorder；权限拒绝/非安全环境会给出明确提示并禁用录音按钮，不影响其它玩法。headless 测试环境未实测真实麦克风。
3. **奖励形态**：探索奖励以金币、动物、宝藏为主；配置中预留的 `decor`/`shard` 类型当前折算为金币，未直接写入果园装饰库存。
4. **插画**：每本绘本研究场景模板在全页复用（同一本书各页共享背景与热区），未做逐页独立绘制；角色形象与配色按区域保持一致。
5. **自动口语评分**：未实现，符合文档约束（不得伪造评分引擎）。
6. 下一步建议：为热门绘本补录句子级音频；接入图鉴碎片与装饰的直接兑换；按页细化插画；在真机上做麦克风与多语音设备兼容测试。

## 八、本地启动

```bash
cd /workspace/english_fruit_game
npm install --registry=https://mirrors.tencent.com/npm/ --replace-registry-host=always
npm run dev        # 默认 http://localhost:5173
npm test
npm run build
```

首页点击「🌈 英语绘本奇幻世界」进入。录音请使用 HTTPS 或 localhost 并在浏览器允许麦克风权限。
