# Stash 按 Wi-Fi SSID 自动切换 直连/规则

连上家里 Wi-Fi → 全站直连（交给路由器代理，避免双重代理）；离开家 → 自动恢复规则分流。
**隧道不断、改写/MITM 照常生效**——这是与"按需连接排除 SSID"（整个停掉 VPN）的本质区别。

要求：Stash ≥ 5.0（事件脚本），本仓库配置已接线（`yaml/Stash_SMART_OCD.yaml` 末尾的
`event:` + `script-providers:`，脚本为 `stash/network-changed.js`）。

## 一、加到 Stash

配置订阅自本仓库，推送后在 Stash 里**更新订阅配置**即可（脚本会随 `script-providers`
自动从 GitHub raw 下载，interval 86400）。不用手动导入任何东西。

## 二、SSID 输入入口（不用改 JS）

SSID 是个人值，不进仓库。入口在 **Stash App 的本地覆写**里设置事件脚本的 `argument`：

1. Stash → **覆写** → 新建**本地覆写**（名字随意，如"家里WiFi"）
2. 粘贴以下内容，把 SSID 换成你自己的（多个用逗号分隔，2.4G/5G 都填上）：

   ```yaml
   event:
     script:
       - name: on-network-changed
         event: network-changed
         argument: 'HomeWiFi_5G,HomeWiFi_2.4G'
         timeout: 30
   ```

3. 保存并启用该覆写。

以后换 Wi-Fi 名只需在 App 里编辑这条覆写的 `argument`，**不改 JS、不改仓库配置**，
订阅更新也不会冲掉它（覆写优先级高于配置）。

> 注意：覆写里要写完整条目（name/event/argument 都带上），兼容合并/替换两种覆写语义。
> `argument` 留空 = 功能关闭（永远 rule，行为与原来一致）。

## 三、验证

1. **先手动确认改写在直连模式下生效**：Stash 里手动切到"直连模式"，试一条你的改写。
   （原理上 mode 只改出站选择，HTTP 引擎照常拦截；实测确认后再自动化。）
2. 连上家里 Wi-Fi → 脚本日志应出现 `[ssid-mode] wifi SSID=xxx：rule → direct`
3. 断开/切到蜂窝 → 日志 `… → rule`，代理恢复分流。

## 四、行为边界

- 手动切到 **global** 模式时脚本不干预，尊重手动选择。
- App 刚启动、网络没发生变化时事件不触发，模式保持上次状态；切换一次 Wi-Fi 即纠正。
- 脚本优先读持久化存储 `home_ssids`，其次 `argument`。前者预留给进阶入口：
  开启"设置→外部访问"后 `POST /script/runtime/store/home_ssids`（需 Bearer 密钥，
  仅限本机回环；请求体格式官方未详述，属实验玩法，一般用 argument 就够了）。