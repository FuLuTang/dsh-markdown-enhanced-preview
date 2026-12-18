# 插件市场上架说明

市场目录来自 [awesome-dsh-plugin](https://github.com/awesome-dsh-plugin/awesome-dsh-plugin)。提交 PR 时在 `data/plugins/` 新增下面这个文件：

`data/plugins/unknown3310v0__dsh-markdown-enhanced-preview.yml`

```yaml
url: https://github.com/unknown3310v0/dsh-markdown-enhanced-preview
name: unknown3310v0/dsh-markdown-enhanced-preview
category: docs
description:
  en: Enhances the right-sidebar Markdown preview in DeepSeek Harness with Mermaid and PlantUML diagrams, an outline, citation buttons, an image lightbox, and a switch to the markstream-vue renderer.
  zh: 增强 DeepSeek Harness 右侧栏的 Markdown 预览：Mermaid / PlantUML 图表、标题目录、Citation 按钮、图片灯箱，并可切换到 markstream-vue 渲染器。
```

提交前确认仓库公开、已添加 `dsh-plugin` topic、README 与描述准确；PR 通过 CI 后由维护者审阅。
