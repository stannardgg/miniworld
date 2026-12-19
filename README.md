# 小小世界终极版（Little World Ultimate）

> 零代码现代 Web 能力创作与实时预览工作台 —— 面向「小小世界」场景的三步式能力配置台、375×812 实时手机沙盒与宿主 SDK 事件联调控制台。

---

## 核心特性

### 1. 左侧工作区：傻瓜式 3 步创作与发布前门禁
- **Step 1 · 基础信息**：配置能力名称（2–16 字）、一句话简介（4–40 字）、所属分区（`能力馆` / `游戏屋` / `小剧场`）、12 款 Lucide 矢量图标与 8 套低饱和现代主题色板。
- **Step 2 · 玩法配置（可视化 / JSON 双模）**：
  - 支持自然语言唤醒词的增删管理。
  - 可视化表单与源码 JSON 编辑器实时双向同步，支持一键格式化。
  - 内置 `safeParseConfigJson` 安全解析器（带行号定位与中文友好错误提示）与 `committedConfig` 合法快照兜底机制，编辑错误时右侧沙盒绝不白屏。
- **Step 3 · 发布前 4 项门禁体检**：
  - 自动校验：基础信息完整、自然语言唤醒词已配置、玩法配置 JSON 合法且结构完整、右侧沙盒运行健康。
  - 未通过项支持点击「去修复」自动跳转至对应步骤并高亮定位输入框。
- **预设配方与非原生反馈**：
  - 内置《今晚吃什么转盘》（`eat_wheel`）与《AI 情绪语音胶囊》（`mood_capsule`）两套完整可交互预设。
  - 切换模板或重置草稿时具备脏数据保护，全程采用自定义温和确认弹窗与 Toast（零 `window.alert` / `window.confirm`）。

### 2. 右侧沙盒：375×812 实时手机预览与联调台
- **双视图实时联动**：支持在入口卡片态与能力运行态之间自由切换，顶部灵动岛实时展示语音、心情与音效播报。
- **四态调试工具栏**：一键切换 `正常态` / `弱网骨架` / `报错重试`，并独立切换 `浅色` / `暗黑` 主题。
- **Mock Host SDK 事件监听台**：实时捕获并展示 `setMood`、`playVoice`、`playSound` 等宿主桥接事件，记录毫秒级时间戳与完整 Payload，支持一键清空。
- **多感官音频引擎**：基于 Web Audio API 预加载解码转盘拨片音效（按转速动态微调音调与音量），配合多轨 MP3 音频提供转盘旋转、中奖庆祝、情绪治愈语音与收藏音效。
- **异常隔离保护**：内置全局与沙盒级 `ErrorBoundary`，异常发生时可优雅降级并一键恢复。

---

## 技术栈

| 类别 | 技术选型 |
| --- | --- |
| 框架与语言 | React 18、TypeScript 5.6、Vite 6 |
| 状态管理 | Zustand 4.5 |
| 样式与动效 | Tailwind CSS 3.4、PostCSS、Framer Motion 11 |
| 图标库 | Lucide React |
| 音频能力 | Web Audio API + HTML5 Audio |

---

## 目录结构

```text
.
├── README.md
├── .gitignore
├── .gitattributes
├── .editorconfig
├── 小小世界终极版.md                  # 产品与交互设计说明文档
└── little-world-ultimate/            # 前端应用源码目录
    ├── index.html
    ├── package.json
    ├── vite.config.ts                # 默认开发端口 5178
    ├── tailwind.config.js
    ├── tsconfig.json
    ├── public/
    │   └── audio/                    # 转盘音效与情绪语音 MP3 资源
    └── src/
        ├── App.tsx                   # 左右分栏主布局（55% 创作区 / 45% 沙盒区）
        ├── main.tsx
        ├── index.css
        ├── bridge/
        │   └── mockHostSdk.ts        # 宿主 SDK 事件总线（发布/订阅/历史记录）
        ├── components/
        │   ├── common/               # ErrorBoundary、GentleConfirmModal、ToastHost、图标组件
        │   ├── creator/              # StepHeader、RecipeQuickBar、Step1~Step3 创作面板
        │   └── simulator/            # PhoneSimulator、AddonToolbar、SdkEventConsole、预设应用
        │       └── presets/          # EatWheelApp、MoodCapsuleApp
        ├── data/
        │   └── presets.ts            # 分区、色板、图标及两套预设默认配置
        ├── store/
        │   └── useWorkbenchStore.ts  # Zustand 全局工作台状态管理
        ├── types/
        │   └── capability.ts         # 核心 TypeScript 类型定义
        └── utils/
            ├── audioEngine.ts        # Web Audio 转盘拨片音与 MP3 音频播放引擎
            └── validator.ts          # JSON 安全解析、Schema 校验与发布门禁评估
```

---

## 快速开始

### 环境要求
- Node.js >= 18
- npm >= 9（或 pnpm / yarn）

### 本地开发

```bash
# 1. 进入项目目录
cd little-world-ultimate

# 2. 安装依赖
npm install

# 3. 启动开发服务器（默认地址 http://localhost:5178）
npm run dev
```

### 类型检查与生产构建

```bash
# 执行 TypeScript 类型检查并构建生产包（输出至 dist/）
npm run build

# 本地预览生产构建结果
npm run preview
```

在线预览：
GitHub Pages：https://stannardgg.github.io/miniworld/

---

## 相关文档

- 完整需求与交互设计说明请查看：[小小世界终极版.md](./小小世界终极版.md)
