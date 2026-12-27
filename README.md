# 葱痛研 · 痛车图鉴

[访问图鉴](https://141grayfox.github.io/miku-itasha/) · [腾讯原册](https://docs.qq.com/doc/DUGdxT0lEaUtpZXhQ) · [更新记录](https://github.com/141GRAYFOX/miku-itasha/actions)

输入几个关键字并用空格分隔，例如「中山 傲虎」。点开车辆后复制浏览器地址即可分享。

## 发布与更新

- docs 目录是由 Word 导出文件建立的基准版本，含 807 条车型记录。直接打开 docs/index.html 可离线浏览。
- 主分支收到提交时部署基准版本。请注意，这会覆盖上一次自动同步的结果。
- 北京时间每天 08:23 和 20:23 计划读取游客可见的腾讯原册，GitHub 可能延迟运行。同步生成的网页仅作为 Pages 成品发布，不写回仓库。
- 手动刷新可在 Actions → Gallery → Run workflow 勾选 sync。取消勾选则恢复基准版本。
- 抓取依赖腾讯文档的画布和图片加载方式。照片缺失、未识别的排版或低于基准数量会中止发布。如原册确实删减条目，请核对后修改 sync.py 的数量检查。公开仓库长期无活动时 GitHub 可能暂停计划任务。
- 如需撤回内容，须核对线上站点、原册、仓库文件及 Git 历史。紧急时可先从 Settings → Pages 取消发布并暂停工作流。

使用 GitHub Free 公开仓库、标准 Linux 运行器与 github.io 域名。请保留公开设置并留意免费服务限制。
