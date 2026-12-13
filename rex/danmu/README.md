# Rex 弹幕模块修复版

在 Rex 模块管理里添加以下 JS 原文链接。启用修复版后，停用对应旧版并重新搜索、选集。新旧模块 ID 分离，设置需要重新填写。不要将含有服务凭据的配置上传到公开仓库。

- [LogVar 1.1.2 非官方修复版](https://raw.githubusercontent.com/aoyexiaoqi/download-center/main/rex/danmu/logvar-rex-1.1.2.js)。搜索和选集不再预下载所有候选的弹幕。修正缺封面、分集映射、缓存写入失败与预告混入等问题。腾讯分片分散到全片获取，合并等待到期时保留已经返回的分片。单次最多并发 10 个请求，未完成时该集的腾讯弹幕可能有缺漏。模块只在本机记录最近一次加载的分片数、耗时和各来源条数，不包含正文或身份信息。可在模块设置中切换合并或取最多，默认最多显示 12000 条，填 0 关闭上限。标题中的来源为候选或已有缓存标签，实际可用来源会随接口状态变化。
- [Meilieage 1.1.0 非官方兼容重写版](https://raw.githubusercontent.com/aoyexiaoqi/download-center/main/rex/danmu/meilieage-danmu-rex-1.1.0.js)。不填服务地址时，向 B 站搜索影视、番剧并读取 XML 弹幕。填入服务后仅向指定的兼容服务请求数据。支持原有的名称加竖线和地址写法、完整弹幕与分片目录、去重、屏蔽词及自定义颜色。默认最多 5000 条，分片按 30 秒窗口独立限制。

两份 JS 独立运行。需要网络，实际覆盖受片源、授权、地区和服务可用性影响。自定义服务地址、Cookie 只在本机设置。请勿将接口地址用作模块导入链接。

## 来源和构建

- Meilieage 版本按[原接口](https://github.com/Meilieage/REX-mod/blob/main/modules/meilieage-danmu.js)独立重写，JS 文件即源码。
- LogVar 基于 maoxiaoc/LogVar 1.1.0 和 huangxd-/danmu_api，沿用 [AGPL-3.0-only](LICENSE-LogVar.txt)。[固定版本上游源码与构建文件](https://github.com/maoxiaoc/LogVar/tree/08cf7b82859c3e7aac7622d74a1caecccc78e300/server)。本目录的 build-logvar-112.cjs 包含本次修改源码，使用 Node.js 在本目录运行以下命令可重新生成修复版。

```sh
curl -fL https://raw.githubusercontent.com/maoxiaoc/LogVar/08cf7b82859c3e7aac7622d74a1caecccc78e300/server/dist/logvar-1.1.0.js -o logvar-1.1.0.js
node build-logvar-112.cjs logvar-1.1.0.js
```
