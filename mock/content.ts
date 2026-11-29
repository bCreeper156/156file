/** ============================================================
 *  Mock 文件内容：为 Markdown / 代码 / 文本预览生成内容
 *  后端接入后替换为真实文件读取接口
 *  ============================================================ */

const MARKDOWN_SAMPLES: Record<string, string> = {
  '笔记.md': `# 📝 晨间笔记

> 2026-08-30 · Creeper156

## 今日目标

- [ ] 完成 156file 前端骨架
- [ ] 复习 Rust 所有权模型
- [ ] 整理本地文件

## 灵感

> Everything 式秒搜的关键在于 **USN Journal + 文件名索引**，
> 而非扫描全盘。

\`\`\`ts
// 索引更新示意
const index = new FileNameIndex()
index.watch(usnJournal)
index.commit()
\`\`\`

## 参考资料

| 主题 | 链接 |
| --- | --- |
| M3 设计 | Material 3 官方文档 |
| Tantivy | github.com/quickwit-oss/tantivy |`,
  'Windows优化教程.md': `# Windows 优化完全指南

## 前言

本教程面向追求极致流畅体验的本地用户，所有操作均在本地完成。

## 1. 关闭不必要服务

- 在 \`services.msc\` 中禁用 **Windows Search** 可换取磁盘占用，但会失去 Everything 依赖的索引。
- 推荐保留 **SysMain**（Superfetch）以加快常用程序启动。

## 2. 清理磁盘垃圾

\`\`\`powershell
# 使用系统清理
cleanmgr /sageset:65535

# 查看大文件
fsutil file queryallocatedranges C:\\Users\\Creeper\\Downloads\\installer.iso
\`\`\`

## 3. 优化启动项

打开任务管理器 → 启动应用 → 禁用不需要的项目。

## 4. 索引优化

> Everything 通过读取 **USN Journal** 实现毫秒级搜索，无需定期全盘扫描。

| 优化项 | 说明 |
| --- | --- |
| 索引 NTFS USN | 秒搜的基础 |
| 排除目录 | 避免索引无效内容 |
| 数据库压缩 | 减小内存占用 |

## 结语

优化不是玄学，是**可测量**的工程。`,
  '影视飓风工作流学习.md': `# 影视飓风工作流学习笔记

## 核心方法论

> 内容为王，但**效率工具**决定产能上限。

## 高效工作流

1. **素材管理**：按 日期/项目/类型 三级目录归档
2. **转码代理**：剪辑用低码率代理，导出再替换原片
3. **版本管理**：文件名带 v1/v2，绝不覆盖
4. **云备份**：成片 + 工程文件双备份

## 工具链

- 剪辑：DaVinci Resolve
- 调色：DaVinci + LUT 库
- 音频：Audition
- 字幕：剪映

## 产出节奏

每周复盘：**产出 > 时长 > 播放量**。

---
*笔记 by 156file Markdown 预览*`,
  '读书笔记.md': `# 读书笔记：《深入理解计算机系统》

## 第三章 程序的机器级表示

- **寄存器**是 CPU 的"工作台"，速度最快但数量有限。
- **栈**用于管理函数调用，\`%rsp\` 指向栈顶。
- 分支/循环在机器层面只是 **jmp** 指令的组合。

\`\`\`c
int sum(int n) {
    int acc = 0;
    for (int i = 0; i <= n; i++) acc += i;
    return acc;
}
\`\`\`

## 第五章 优化程序性能

> Amdahl 定律：优化最耗时的部分收益最大。

- 消除循环的低效率
- 减少过程调用
- 用条件传送代替分支预测

---
*已读 40%*`,
  '需求文档.md': `# 156file 需求文档 v1.0

## 背景

本地文件数量快速增长，需要一款**本地优先**的 Web 文件管理器。

## 核心功能

| 功能 | 优先级 | 说明 |
| --- | --- | --- |
| 文件浏览 | P0 | 列表/网格双视图 |
| 秒搜 | P0 | Everything IPC |
| 全文检索 | P1 | Tantivy 索引 |
| 预览 | P0 | 图片/MD/代码/视频 |
| 大文件分析 | P1 | 环形图 + 列表 |
| 临时分享 | P2 | token 过期控制 |

## 非功能需求

- 局域网内 < 200ms 响应
- 内存占用 < 200MB
- 支持 PWA 安装`,
  '技术选型.md': `# 技术选型

| 层 | 选择 | 理由 |
| --- | --- | --- |
| 前端 | Vue 3 + Vite | 生态成熟、开发快 |
| UI | Naive UI + M3 | 组件全、风格现代 |
| 后端 | Rust + Axum | 性能兜底 |
| 搜索 | Everything + Tantivy | 文件名秒搜 + 全文 |

## 决策记录

- 不绑定特定穿透服务（用户自选）
- 鉴权由应用自身 JWT 完成`,
  'plan.md': `# 156file 开发计划

## Phase 1：地基
- [x] Vite + Vue 3 初始化
- [x] M3 CSS 变量
- [ ] Naive UI 样式覆盖

## Phase 2：骨架
- [x] 路由配置
- [ ] AppLayout 静态骨架
- [ ] mock 数据

## Phase 3：文件浏览
- [ ] 列表视图
- [ ] 网格视图
- [ ] 排序/选择

## Phase 4：搜索
- [ ] SearchOverlay 浮层
- [ ] 筛选 Chip`,
}

const CODE_SAMPLES: Record<string, string> = {
  'todolist.ts': `// TodoList — 一个极简的 TypeScript 示例
interface Todo {
  id: number
  title: string
  done: boolean
}

const todos: Todo[] = []

function addTodo(title: string): Todo {
  const todo: Todo = { id: todos.length + 1, title, done: false }
  todos.push(todo)
  return todo
}

function toggleTodo(id: number): void {
  const todo = todos.find((t) => t.id === id)
  if (todo) todo.done = !todo.done
}

function render(): void {
  todos.forEach((t) => console.log(\`\${t.done ? '[x]' : '[ ]'} \${t.title}\`))
}

// demo
addTodo('搭建 Vite 项目')
addTodo('实现 M3 主题')
toggleTodo(1)
render()
`,
  'utils.py': `# -*- coding: utf-8 -*-
"""通用工具函数"""
from pathlib import Path
from typing import Iterator


def walk_files(root: Path) -> Iterator[Path]:
    """递归遍历所有文件"""
    for p in root.rglob("*"):
        if p.is_file():
            yield p


def human_size(num: int) -> str:
    """字节 → 可读大小"""
    for unit in ["B", "KB", "MB", "GB", "TB"]:
        if num < 1024 or unit == "TB":
            return f"{num:.1f} {unit}"
        num /= 1024
`,
  'main.rs': `//! 156file 后端骨架（Phase 8 接入）
use axum::{routing::get, Router};

async fn health() -> &'static str {
    "156file backend is running"
}

async fn list_dir() -> &'static str {
    "{\\"items\\": []}"
}

#[tokio::main]
async fn main() {
    let app = Router::new()
        .route("/api/health", get(health))
        .route("/api/files", get(list_dir));

    let listener = tokio::net::TcpListener::bind("127.0.0.1:3000")
        .await
        .unwrap();
    println!("listening on http://127.0.0.1:3000");
    axum::serve(listener, app).await.unwrap();
}
`,
  'App.vue': `<script setup lang="ts">
import { RouterView } from 'vue-router'
import { NConfigProvider, NMessageProvider, NDialogProvider } from 'naive-ui'
import { m3ThemeOverrides } from './theme'
</script>

<template>
  <NConfigProvider :theme-overrides="m3ThemeOverrides">
    <NMessageProvider>
      <NDialogProvider>
        <RouterView />
      </NDialogProvider>
    </NMessageProvider>
  </NConfigProvider>
</template>
`,
  'AppLayout.vue': `<script setup lang="ts">
import Sidebar from './Sidebar.vue'
import TopBar from './TopBar.vue'
</script>

<template>
  <div class="app-layout">
    <Sidebar />
    <div class="app-main">
      <TopBar />
      <main class="app-content">…</main>
    </div>
  </div>
</template>

<style scoped>
.app-layout {
  display: flex;
  height: 100vh;
}
.app-main {
  flex: 1;
  display: flex;
  flex-direction: column;
}
</style>
`,
  'index.ts': `// 入口文件示例
import { createApp } from 'vue'
import App from './App.vue'

createApp(App).mount('#app')
`,
  'router.ts': `import { createRouter, createWebHistory } from 'vue-router'

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', component: () => import('./pages/Browse.vue') },
    { path: '/preview/:id', component: () => import('./pages/Preview.vue') },
  ],
})

export default router
`,
  'store.ts': `import { defineStore } from 'pinia'

export const useAppStore = defineStore('app', {
  state: () => ({ count: 0 }),
  actions: {
    inc() {
      this.count++
    },
  },
})
`,
  'styles.css': `/* 全局样式 */
:root {
  --color-primary: #6750a4;
  --radius-card: 28px;
}

.card {
  border-radius: var(--radius-card);
  background: var(--color-primary);
}
`,
  'package.json': `{
  "name": "156file",
  "private": true,
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "vite build"
  },
  "dependencies": {
    "vue": "^3.5.0"
  }
}
`,
  'vite.config.ts': `import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
  plugins: [vue()],
})
`,
  'index.html': `<!DOCTYPE html>
<html lang="zh-CN">
  <head>
    <meta charset="UTF-8" />
    <title>156file</title>
  </head>
  <body>
    <div id="app"></div>
    <script type="module" src="/src/main.ts"></script>
  </body>
</html>
`,
  'Cargo.toml': `[package]
name = "156file"
version = "0.1.0"
edition = "2021"

[dependencies]
axum = "0.7"
tokio = { version = "1", features = ["full"] }
serde = { version = "1", features = ["derive"] }
tower-http = { version = "0.5", features = ["fs"] }
`,
  'worker.rs': `// 后台索引 worker
use tantivy::Index;
use std::sync::Arc;

pub struct Indexer {
    pub index: Arc<Index>,
}

impl Indexer {
    pub fn new(index: Index) -> Self {
        Self { index: Arc::new(index) }
    }

    pub fn search(&self, query: &str) -> Vec<String> {
        // 占位：真实实现见 Phase 8
        Vec::new()
    }
}
`,
  'main.go': `package main

import "fmt"

func main() {
    fmt.Println("native 示例")
}
`,
  'build.rs': `fn main() {
    println!("cargo:rerun-if-changed=src");
}
`,
}

const TEXT_SAMPLES: Record<string, string> = {
  '待办清单.txt': `156file 开发待办清单
======================

前端
- [ ] 文件列表视图
- [ ] 网格视图 + 缩略图
- [ ] 搜索浮层动画
- [ ] 预览页布局
- [ ] 大文件分析环形图
- [ ] 设置页表单

后端（Phase 8）
- [ ] Rust + Axum 服务
- [ ] 文件系统 API
- [ ] Everything IPC 接入
- [ ] Tantivy 全文索引
- [ ] JWT 鉴权

其他
- [ ] PWA manifest
- [ ] 穿透方案文档
`,
  'error.log': `[2026-08-30 09:12:03] INFO  服务启动完成，监听 127.0.0.1:3000
[2026-08-30 09:12:05] INFO  收到 /api/health 请求，耗时 1ms
[2026-08-30 09:12:11] WARN  目录 /C盘/Windows/Temp 无权限访问，已跳过
[2026-08-30 09:12:14] ERROR 索引任务失败：数据库锁定，重试中…
[2026-08-30 09:12:15] INFO  重试成功，索引已更新 2048 条
[2026-08-30 09:12:20] INFO  收到 /api/files 请求，返回 42 项
[2026-08-30 09:13:02] WARN  预览请求超出大小限制（>50MB），已拒绝
[2026-08-30 09:13:10] INFO  Everything IPC 连接建立，查询耗时 0.02s
[2026-08-30 09:13:33] INFO  分享链接已创建，有效期 24h
`,
  '片单.txt': `2026 观影片单
=============

科幻
- 星际穿越（重看）
- 降临
- 银翼杀手 2049

剧情
- 奥本海默
- 触不可及

动画
- 蜘蛛侠：纵横宇宙
`,
}

const OFFICE_TEXT: Record<string, string> = {
  '会议纪要.docx': `会议纪要
========

时间：2026-08-28 10:00
主题：156file 周会

1. 前端骨架已通过评审
2. 搜索方案确定：Everything + Tantivy 双引擎
3. 下周交付：文件浏览 + 预览 MVP

负责人：Creeper156
`,
  '预算表.xlsx': `项目预算（单位：元）
=====================

| 项目 | Q3 | Q4 | 合计 |
| --- | --- | --- | --- |
| 开发人力 | 60,000 | 40,000 | 100,000 |
| 服务器 | 3,000 | 3,000 | 6,000 |
| 工具订阅 | 1,200 | 1,200 | 2,400 |
| 合计 | 64,200 | 44,200 | 108,400 |
`,
  '产品路演.pptx': `156file 产品路演
=================

一、痛点
  本地文件散乱，搜索慢

二、方案
  本地优先的 Web 文件管理器
  - 秒搜（Everything）
  - 全文检索（Tantivy）
  - 多格式预览

三、差异化
  本地运行、隐私安全、可穿透分享

四、路线图
  Q4 MVP → Q1 稳定版
`,
}

export function getMockContent(name: string, kind: 'md' | 'code' | 'text' | 'office'): string {
  const pool =
    kind === 'md'
      ? MARKDOWN_SAMPLES
      : kind === 'code'
        ? CODE_SAMPLES
        : kind === 'text'
          ? TEXT_SAMPLES
          : OFFICE_TEXT
  return pool[name] ?? `（暂无「${name}」的模拟内容，后端接入后将读取真实文件）\n\n这是 156file 的预览占位内容。`
}

export function isMarkdown(name: string): boolean {
  return name in MARKDOWN_SAMPLES
}

export function isCode(name: string): boolean {
  return name in CODE_SAMPLES
}
