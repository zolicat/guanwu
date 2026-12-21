# 观物 · Guanwu

**为练习看设计而做的中文 Android 应用。** 看一幅画、拆解一间房，或者把两个舞台放在一起，试着说清楚它们为什么给人不同的感受。

[下载 Android APK](https://github.com/zolicat/guanwu/releases/download/v2.0.0/Guanwu-2.0.0.apk) · [版本与校验](https://github.com/zolicat/guanwu/releases/tag/v2.0.0) · [使用与构建](GUIDE.md) · [本周设计](https://github.com/zolicat/guanwu-weekly) · [English](README.en.md)

| 作品拆解 | 风格图鉴 | 图片赏析 | 空间实验室 |
| :--: | :--: | :--: | :--: |
| <img src="docs/images/article.png" width="204" alt="神奈川冲浪里的构图与比例"> | <img src="docs/images/explore.png" width="204" alt="按设计领域查阅风格图鉴"> | <img src="docs/images/studio.png" width="204" alt="在拱门后的大阶梯上叠加三分线"> | <img src="docs/images/space.png" width="204" alt="调整客厅家具并查看间距"> |

以上截图来自 2.0 的本地界面。作品图像出自[大都会艺术博物馆开放馆藏](SOURCES.md)。

## 从一个问题开始

- **人会先看哪里？** 打开「今日」的《神奈川冲浪里》，比较浪尖、船和远处的富士山。进入图片赏析，打开三分线，切到灰阶，再看构图是否依然成立。
- **同样的房间，为什么有的让人想多坐一会儿？** 在「探索 → 在线 → 室内」找两家咖啡馆，各选一张照片加入对比。左右两边可以独立翻图，再试着在空间实验室里改变座位间距。
- **场景怎么讲故事？** 分别查看影视、舞台、展览和装置，沿缩略图切换视点。给收藏写上「前景」「边界」「灯光」等标签，将它们放在同一块情绪板里。

## 内容从哪里来

离线可用的部分包括 20 件开放馆藏、12 节课、14 个设计风格、10 位设计师、8 篇典藏选编和构图、配色、空间练习。[教学参考](LEARNING.md)列出学习材料和延伸阅读。

在线图库接入 Design Milk、Dezeen 和谷德的八条公开订阅。可按项目、城市、材料等搜索，也能按类别、风格、地区、发表年份、材料和色调筛选。保留原文标题，中文标签根据来源文字匹配，可能漏标或误判。图片和项目数量取决于来源，部分条目需要打开原文。

[本周设计](https://github.com/zolicat/guanwu-weekly)按北京时间每周日 18 点截稿，按日期保存往期。首批回溯选编的日期有间隔。后续按来源内容和主题规则组稿，材料不足时暂缓出刊。联网可补齐归档，在「设置 → 在线内容」开启提醒。实际送达时间受网络和系统调度影响。

## 安装与隐私

1. 在 [Releases](https://github.com/zolicat/guanwu/releases/latest) 下载以 `.apk` 结尾的文件。需要 Android 8.0 或以上，建议更新 Android System WebView。
2. 从同签名的 1.0.1 升级可直接覆盖安装。若出现签名冲突，请先核对安装来源。卸载应用会清除本机记录。
3. 无需注册。收藏、笔记、喜好、练习和保存的图片副本留在设备上。联网更新会访问内容来源、图片主机和 GitHub 周刊索引。缓存可能被系统清理，想保留单图可在图片赏析中点「收藏图片」。

AI 赏析为可选功能。只有自行配置阿里云百炼北京地域的密钥并确认发送后，才会把当前图片的压缩副本和赏析提示发给 Qwen3-VL-Plus，可能产生费用。密钥通过 Android Keystore 保护。无需密钥即可在本地取色、查看明度和练习构图。

## 开发与贡献

使用 JDK 21、Node.js 22 或以上、Android SDK Platform 36 和 Build Tools 35.0.0。设置 `JAVA_HOME` 和 `ANDROID_HOME` 后，在 macOS 或 Linux 环境运行以下命令。

```sh
node --test tests/*.test.mjs
bash build.sh
```

默认生成 `out/Guanwu-unsigned.apk`。安装前需自行签名。页面回归、模拟器测试和本地签名步骤见[构建与复测](GUIDE.md#构建与复测)。

欢迎提交可复现的问题、分类修正和带来源的教学练习。反馈时请写明系统版本、应用版本、操作步骤、预期与实际结果。请勿附上密钥、私人照片或未获授权的素材。

## 许可

项目原创代码、文档、课程文字和示意图采用 [MIT 许可](LICENSE)。馆藏、字体、图标及在线内容的授权范围见[第三方声明](THIRD_PARTY_NOTICES.md)。
