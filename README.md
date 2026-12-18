# CctvLive — Samsung Tizen TV 央视直播

一个面向 **Samsung Tizen 电视** 的轻量直播应用：CCTV-1～14 + CCTV-5+，每个频道内置 3 条源，播放失败自动切换备用源。

- 纯 Tizen Web App，不需要电脑中继
- 使用电视原生 **AVPlay** 播放 HLS
- 仅依赖 ES5 / WebKit 538.1，适配 2016 年 Tizen 2.4 老电视
- 默认频道源来自公开 IPTV 列表，非央视官方源

## 兼容性

| 平台 | 支持情况 |
|---|---|
| Samsung Tizen 2.3 / 2.4 电视（2015–2016） | **已验证**（开发模式 + Tizen 证书） |
| 较新的 Samsung Tizen 电视 | 未验证；部分机型可能需要 Samsung 证书和更新的 manifest profile |
| Tizen 手机 / 其他设备 | 不支持 |
| Android TV / Google TV | 不支持（需要重写播放器，不能用 Tizen AVPlay） |
| LG webOS / 其他系统 | 不支持 |
| 浏览器 | 不是网页版；浏览器不能直接装这个包 |

**这不是“系统通用软件”**，它是 Samsung Tizen TV Web App。代码依赖：

- `webapis.avplay`（Samsung TV 原生视频 API）
- `tizen:profile name="tv"`
- Tizen 应用签名和开发模式安装

如果要在 Android TV 上发布，需要把播放层换成 ExoPlayer/Media3，界面层可以复用；Tizen 的 AVPlay 代码不能原样运行。

## 功能

- CCTV-1、2、3、4、5、5+、6、7、8、9、10、11、12、13、14
- 每个频道 3 条 HLS 源，主源失败自动切换备用源
- 备用源全部失败后显示诊断信息，可手动重试
- 遥控器上下选台、Enter 播放、Enter 全屏、Back 退出
- 显示 AVPlay 状态、错误阶段和最近 trace，便于排查旧电视兼容问题

## 需要准备

- Tizen Studio（带 CLI 和 TV 扩展）
- 已启用的电视 **Developer mode**
- PC 和电视在同一局域网
- 一个 Tizen 签名配置（security profile）和自己的作者证书
- 2016 年 Tizen 2.4 电视通常需要：
  - Tizen author 证书 + Tizen public distributor 签名链
  - SHA-256 签名（Tizen Studio 6.1 内置 signer 默认可能是 SHA-512）
  - manifest 使用 `required_version="2.3"`、`tv` profile；不要改成 `tv-samsung`、2.4 或 `screen.size.normal...`，这些在老电视上曾导致黑屏

仓库不包含任何证书、密钥、密码、电视 IP、设备 DUID 或个人信息。

## 构建 / 安装

先在电视上开启开发者模式：

1. 打开 Apps → App Settings（滚到最底部）→ 输入 `12345`
2. Developer mode 打开，Host PC IP 填运行 Tizen Studio 的电脑 IP
3. 断电 15 秒后重启电视（必须重启，否则端口 26101 可能不开放）

确认 TV 可连接：

```powershell
C:\tizen-studio\tools\sdb.exe connect <TV_IP>:26101
C:\tizen-studio\tools\sdb.exe devices
```

只构建：

```powershell
.\Build-Install.ps1 -Studio 'C:\tizen-studio' -Profile 'TVProfile'
```

构建并安装/启动：

```powershell
.\Build-Install.ps1 `
  -Studio 'C:\tizen-studio' `
  -Profile 'TVProfile' `
  -Serial '<TV_IP>:26101' `
  -Target '<MODEL_FROM_SDB_DEVICES>' `
  -Install -Launch
```

`-Target` 省略时，脚本会从 `sdb devices` 的输出中自动读取。`-Install` 前必须能列出设备。

脚本会：

- 复制白名单源文件到一个全新的 `builds/<timestamp>` 目录
- 调用 `tizen package` 生成 `.wgt`
- 检查包内的 `author-signature.xml` / `signature1.xml` 是否使用 SHA-256，避免 Tizen 2.4 安装报错
- 安装/启动时使用你指定的 `Serial`，不写死任何 IP 或设备型号

## 签名说明

本仓库不提供证书。创建证书和 profile 的步骤取决于你的 Tizen Studio 版本，基本流程是：

1. 创建 Tizen author 证书
2. 创建 Tizen distributor profile（2016 年电视使用 Tizen 公共 distributor）
3. 在 `tizen package -s <profile>` 中使用该 profile

**Tizen 2.3/2.4 必须使用 SHA-256。** Tizen Studio 6.1 的
`org.tizen.common.sign_<version>.jar` 中 `TizenIncrementalSigner` 可能默认使用 SHA-512，导致电视报安装错误 118。需要把 signer 的算法 URI 改成：

- `http://www.w3.org/2001/04/xmlenc#sha512` → `http://www.w3.org/2001/04/xmlenc#sha256`
- `http://www.w3.org/2001/04/xmldsig-more#rsa-sha512` → `http://www.w3.org/2001/04/xmldsig-more#rsa-sha256`

修改前备份 jar；修改后重新打包。仓库的构建脚本会验证最终包确实是 SHA-256。

> 2023+ Samsung TV 的安装 / 证书要求可能不同，需要使用 Samsung 证书和设备开发者身份；上述 Tizen 证书流程只针对老款 Tizen TV。

## 频道源

编辑 [CctvLive/js/channels.js](CctvLive/js/channels.js)：

```js
{
  id: "cctv1",
  name: "CCTV-1 综合",
  url: "主源",
  urls: ["主源", "备用源1", "备用源2"],
  sourceStatus: "3 源 / 自动切换"
}
```

- `urls` 是实际使用的源数组，`url` 用于兼容和显示
- 任意 HLS 源都可以加入，但要自行确认编码、台标和稳定性
- 默认源来自 [unusual-cpu/iptv-live-hub](https://github.com/unusual-cpu/iptv-live-hub) 的 CCTV 列表快照
- 公开 IPTV 源有时效性，会失效或更换；本项目没有自动在线更新
- 这些源不是央视官方源，不保证实时性、画质或长期可用

## 已知限制

- 首次播放可能等待数秒，取决于源站和 Tizen 2.4 的 AVPlay
- 极端情况下 AVPlay 可能无法立即释放；代码会先自动切源、等待释放，仍失败时才提示退出重开
- CCTV-10 等频道如果主源超时，会自动尝试备用源
- 没有官方央视频 Tizen 客户端；不要期待和官方 App 一样稳定
- 没有回看、EPG、登录、投屏、倍速等功能
- 源站或网络失败时，备用源也会失败；需要更新 `channels.js`
- 只适合个人测试/家庭使用，不要把 IPTV 内容再分发

## 安全与法律

- 应用不安装 APK，也不执行来自频道的 JavaScript；频道 URL 只交给电视的 AVPlay 播放 HLS/TS 视频流
- 应用不包含遥测、账号、上传、设备指纹或远程控制代码
- 第三方频道服务器可以看到电视的 IP；不要把应用暴露到不可信网络
- 应用与央视 / 央视频无关联，不托管、不拥有、不分发任何节目内容
- 直播源和频道标识归其权利人所有；使用前请确认当地法律和服务条款
- 本项目不鼓励对受保护内容进行再分发或商业使用

## 项目来源 / 致谢

- 初始 Tizen TV AVPlay 播放思路参考 [kosmodrey/hackTV](https://github.com/kosmodrey/hackTV)
- 默认 CCTV 源快照来自 [unusual-cpu/iptv-live-hub](https://github.com/unusual-cpu/iptv-live-hub)（MIT）
- Android TV 对照项目：[HughDai/cctv_live](https://github.com/HughDai/cctv_live)（仅参考，不包含其代码或 APK）
- 本项目源码以 MIT License 发布（见 `LICENSE`）；第三方内容和流地址不在此许可范围内
