# Dash for Tesla Web Workbench（全新项目版）

这是一个面向 **Dash for Tesla** 的 Web 工作台项目：
- 连接 Tesla Fleet API
- 实时监控加速踏板和电机转速
- 记录会话并输出分析报告
- 支持 CSV / JSON 导出

App Store（iOS）：https://apps.apple.com/pl/app/dash-for-tesla/id6758935103

---

## 为什么重构

本仓库已从“单一页面小工具”升级为“可持续迭代的项目基础版（MVP）”，目标是支持后续完整产品化开发：

1. **产品入口更清晰**：页面顶部直接给出 App 下载入口。
2. **目标阶段更清晰**：界面明确展示“连接采集 → 实时可视化 → 分析导出 → 产品化迭代”。
3. **结构更清晰**：UI 布局按功能区拆分，便于继续扩展。

---

## 当前功能

- Tesla API 凭据输入与连接
- 实时显示：
  - 加速踏板（百分比 + 仪表 + 进度条）
  - 电机转速（RPM + 仪表 + 进度条）
- 历史趋势图（踏板 / 转速）
- 会话分析报告
- 数据导出：CSV、JSON

---

## 快速启动

```bash
./start.sh
# 或
python3 -m http.server 8000
```

然后打开：
- http://localhost:8000

---

## 项目结构

```text
duducar/
├── index.html            # 新版工作台 UI（项目入口）
├── tesla-monitor.js      # 连接、采集、实时更新
├── fleet-telemetry.js    # Telemetry 相关逻辑
├── chart-display.js      # 趋势图展示
├── data-analytics.js     # 分析、报告、导出
├── start.sh              # 本地启动脚本
└── README.md
```

---

## 后续建议（下一阶段）

1. 把内联 CSS 抽离为独立样式文件。
2. 引入模块化构建（Vite/Next.js）并加上环境变量管理。
3. 增加“模拟数据模式”开关，便于无车开发与演示。
4. 添加单元测试和 E2E 测试，覆盖关键交互。
5. 增加日志与错误追踪（Sentry / OpenTelemetry）。

---

## 声明

本项目仅用于学习与开发验证，请遵守 Tesla API 与相关服务条款。
