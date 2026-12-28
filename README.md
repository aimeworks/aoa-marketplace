# AOA 插件市场

AOA 的插件目录。`marketplace.json` 列出可安装的插件，每个版本都固定了下载地址和 SHA-256。安装包放在 GitHub Releases。

## 使用

在 AOA 服务端配置环境变量，然后打开「扩展插件 → 插件市场」：

```sh
AOA_PLUGIN_MARKETPLACES_JSON='[{"id":"aimeworks","name":"AOA 插件市场","url":"https://raw.githubusercontent.com/aimeworks/aoa-marketplace/main/marketplace.json"}]'
```

## 发布插件

1. 把版本号写进 `plugin.json`，打成 ZIP，`plugin.json` 放在 ZIP 根目录。TypeScript 入口要带上预构建产物。
2. 把 ZIP 上传到你自己仓库的 GitHub Release。
3. 提一个 PR，在 `marketplace.json` 里加上这个版本。

`node scripts/check.mjs` 会下载每个 ZIP，核对摘要、ID 和版本。PR 上会自动运行。

已发布的版本不能换包。内容有变化就发新版本。

本仓库自带的插件在 `plugins/` 下，用 `scripts/pack.sh <plugin-id>` 打包，同样的文件会得到同样的摘要。

---

# AOA plugin market

`marketplace.json` lists the plugins AOA can install. Every version has a fixed download link and SHA-256. Packages are GitHub Release assets.

To list a plugin, upload its ZIP (with `plugin.json` at the root) to a release in your own repository, then open a pull request that adds the version to `marketplace.json`. `node scripts/check.mjs` downloads each ZIP and checks its digest, ID and version. A published version never changes: release a new version instead.
