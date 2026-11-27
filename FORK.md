# Perrin Learn 维护说明

此仓库从 LearnHarness 0.7.0 的本机定制版起步。后续改动以本仓库的 `main` 为准，不依赖上游合并 #815、#816、#817。

- **来源：** [LearnHarness](https://github.com/amosblomqvist/learnharness)。本地基线为 `e4436ce`，包含定制排版、答后复盘和学习资料选择；其上的 Windows 标题栏修正也在本仓库中。沿用原项目的 LICENSE 和第三方许可声明。
- **本地使用：** 项目源码与已安装的桌面程序分开。这里不存放个人会话、账号凭据或运行配置。
- **应用标识：** io.github.94yi.perrinlearn；Windows 下的默认桌面资料目录为 `%APPDATA%\Perrin Learn`。新旧应用独立保存数据，不自动迁移。
- **更新：** 桌面安装包从 [94yi/perrin-learn Releases](https://github.com/94yi/perrin-learn/releases) 检查新版本；发布流程见[桌面发布说明](docs/desktop-release.md)。
