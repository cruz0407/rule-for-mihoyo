# Stash 配置参考（本仓库用）

整理自 Stash 官方文档 49 页、官方兼容性声明与 Rule-Hub 校验器，供改 `yaml/Stash_*.yaml` 时查阅。

## 来源

- 文档索引：https://stash.wiki/llms.txt
- 配置样例：https://stash.wiki/configuration/example-config
- 规则集：https://stash.wiki/rules/rule-set
- 规则类型：https://stash.wiki/rules/rule-types
- 策略组：https://stash.wiki/proxy-protocols/proxy-groups
- 智能策略组：https://stash.wiki/proxy-protocols/smart-group
- 远程代理集：https://stash.wiki/proxy-protocols/proxy-providers
- 内置 DNS：https://stash.wiki/features/dns-server
- 官方兼容性声明：https://stash.ws/clash
- 在线生成/校验器：https://your98k.github.io/Rule-Hub/builder.html（代码 `assets/stash-engine.js`）

关键官方结论：Stash 完整实现 Clash 配置标准；“某一客户端独有的特性会被忽略，而不是让文件报错”。

## 顶层字段

| 类别 | 字段 |
|---|---|
| 会读取 | `mode`、`log-level`、`ipv6`、`dns`、`hosts`、`http`、`script`、`script-providers`、`cron`、`proxies`、`proxy-groups`、`proxy-providers`、`rule-providers`、`rules` |
| App 管理，不要写进配置文件 | 端口组（`port`/`socks-port`/`mixed-port`/`redir-port`/`tproxy-port`）、`allow-lan`、`external-controller`、`secret`、`external-ui`、`profile`、`tun`、顶层 `udp` |
| mihomo 独有，Stash 忽略 | `unified-delay`、`geodata-mode`、`geodata-loader`、`geo-auto-update`、`geo-update-interval`、`geox-url`、`tcp-concurrent`、`find-process-mode`、`lgbm-auto-update`、`lgbm-update-interval`、`lgbm-url`、`sniffer`、`listeners` |

注意：`external-controller` 在 Stash 里由 App 的“外部控制”开关 + API 密钥管理；写 `0.0.0.0:9090` 没有意义，若被某版本读取还等于无鉴权开放。

## DNS

支持：

`enable`、`ipv6`、`enhanced-mode`（默认/仅 fake-ip）、`fake-ip-range`、`fake-ip-filter`、`default-nameserver`、`nameserver`、`nameserver-policy`、`proxy-server-nameserver`、`proxy-server-nameserver-policy`、`fallback`、`fallback-filter`、`follow-rule`、`skip-cert-verify`、`user-agent`。

要点：

- `fake-ip-filter` 支持通配域名、`geosite:`、`rule-set:`。
- `follow-rule: true` = DNS 查询按分流规则走代理（对应 mihomo 的 `respect-rules`）。官方推荐**默认关闭**：“绝大部分场景下，不需要开启此配置；请仅在必要时开启”。开启会让 DNS 经代理转发，可能破坏 CDN 就近调度、并产生递归查询；开启前要满足以下之一：代理服务器地址是 IP / DNS 服务器地址是 IP / 配了 `proxy-server-nameserver`。
- Stash 没有：`cache-algorithm`、`prefer-h3`、`respect-rules`、`fake-ip-filter-mode`、`listen`。DoH3 写在 URL 后缀 `#h3=true`。
- 建议 `fake-ip-filter` 除 rule-set 外保留静态兜底：`+.lan`、`+.local`、`+.home.arpa`、`*.msftconnecttest.com`、`*.msftncsi.com`，防止规则集加载失败时内网域名被 fake-IP。

## 策略组

类型：`select`、`smart`、`url-test`、`fallback`、`load-balance`、`relay`。

常用字段：`proxies`、`use`、`use-url`、`include-all`、`include-all-proxies`、`include-all-providers`、`filter`、`exclude-filter`、`exclude-type`、`url`、`interval`、`tolerance`、`lazy`、`strategy`、`hidden`、`icon`、`ssid-policy`。

- `filter` 用反引号 `` ` `` 分隔多条正则。
- `include-all-proxies` 只引入顶层 `proxies`，不含其他组和 `DIRECT`/`REJECT`。
- `fallback` 按顺序选**第一个健康的**成员；不是“默认第二个”，也不能手动选择。需要手动切换就改用 `select`。
- `smart` 组：只用真实节点（`proxies`/`use`/`include-all*`），不要嵌套其他组或内置策略；`interval`/`lazy`/`tolerance` 不生效；`benchmark-disabled: true` 可关后台探测。
- **`policy-priority` 方向与 mihomo 相反**：
  - Stash：数值越小优先级越高（`<1` 提高，`>1` 降低），默认 `1`。
  - mihomo（vernesong smart）：权重是乘法因子，`>1` 才提高。
  - 从 mihomo 抄 `0.4`/`0.65` 到 Stash，会从“避让”变成“优先”。

## 远程代理集 / 规则集

代理集：`url`、`interval`、`filter`、`path`、`headers`、`benchmark-url`、`benchmark-timeout`；`path` 可选，建议填写用于本地缓存。

规则集：

- `behavior`：`domain`、`ipcidr`、`classical`（官方示例也有 `domain-text`、`ipcidr-text`）。
- `format`：`yaml`、`text`；`mrs` 仅支持 `domain` / `ipcidr`。
- 支持 `path` 本地缓存、`headers`、`type: inline` + `payload`。
- `ipcidr` 规则集在 `rules` 里要带 `no-resolve`。

## 规则

- 兜底写 `MATCH`，不要写 `FINAL`。
- Rule-Hub 校验器会拦 iOS 不支持的 `PROCESS-NAME`、`PROCESS-PATH`、`PROCESS-PATH-REGEX`、`URL-REGEX`（本仓库配置未使用）。
- IP 类规则（`IP-CIDR`/`GEOIP`/`IP-ASN`）建议 `no-resolve`；例外是末尾兜底的 `GEOIP,CN,DIRECT` 故意不带：未匹配域名解析后判 CN → DIRECT，非 CN 落入 `MATCH` 走代理（首次多一次 DNS 往返，之后走缓存）。

## YAML 锚点

Stash 文档没有承诺支持 YAML 合并键 `<<`。本仓库配置用了 `rule-anchor`、`*FilterHK`、`<<: *Smartselect`：

- 若导入正常，说明解析器支持，可保留。
- 若导入后智能组只剩 `name`/`filter`（没有 `type`），就是合并键没展开，需要把锚点展开成显式字段。

Rule-Hub 生成器自身能解析锚点，但它导出的 Stash 配置是展开写法。

## 本配置（`yaml/Stash_SMART_OCD.yaml`）的决策

- 删除全部确认 mihomo 独有的字段：`unified-delay`、`geodata-*`、`geox-url`、`tcp-concurrent`、`find-process-mode`、`lgbm-*`、`sniffer`、`listeners`、DNS 的 `cache-algorithm`/`prefer-h3`/`respect-rules`/`fake-ip-filter-mode`、smart 的 `uselightgbm`/`collectdata`/`prefer-asn`、组级 `timeout`/`max-failed-times`/`disable-udp`。
- 删除 Stash 由 App 管理的字段：端口组、`allow-lan`、`external-controller`、`profile`、`tun`、`dns.listen`、顶层 `udp`。
- 删除死锚点/死组：`FilterGame`、`UrlTest`、`FallBack`、`LoadBalance`、`RuleProviders`、`🎯 直连`（引用改为 `DIRECT`）。
- `smart` 组移除 `policy-priority`；7 个智选组保留 `smart`，`⏱全球智选` 用 `FilterAll` 纳入所有节点。
- TikTok 分流已删除：不设 `🎵 TikTok` 分组、不引用 `TikTok_OCD_Domain`，TikTok 流量走后续通用规则（原规则集里的 `+.snssdk.com`/`+.bytedapm.com` 也不再命中该方法）。
- `🐟 漏网之鱼` 为 `select`：默认第一个 `🚀 节点选择`（其默认 `⏱全球智选` 是 smart，仍有自动选路），可手动切到 `DIRECT`。`MATCH` 与组类型无关，任何类型都能接住未匹配流量。
- 接线 `ai_custom.yaml` → `RULE-SET, ai_custom, 🤖 AI`（`+.micuapi.ai`）。`emby_own.yaml`/`emby_own_suger` 暂未接线。
- 新增 `games` 规则集（DustinWin）→ `🎮 游戏平台` select（默认 `DIRECT`，可切 `🚀 节点选择`）；未加 `games-cn` 与 `google-cn`。
- CN 分流：`Global` 之后、`ChinaMax` 之前加 `GEOSITE,cn,DIRECT`（补长尾，不改 Global 优先级）；末尾 `GEOIP,CN,DIRECT` 不带 `no-resolve` 兜底（未匹配域名解析判 CN → DIRECT，否则落 `MATCH` 走代理），其余 IP 规则保留 `no-resolve`。
- DNS：`follow-rule: true` 已开启（官方默认建议关闭，开启后 DNS 走代理，需留意 CDN 就近调度与递归问题）；`default-nameserver` 改为 223.5.5.5 / 119.29.29.29；`fake-ip-filter` 加静态兜底。
- DNS 分流（试验）：在配置中加入 mihomo 同名的 `direct-nameserver`（`doh.pub` + IP 形式 `https://223.5.5.5/dns-query`）和 `direct-nameserver-follow-policy: true`，默认 `nameserver` 改为境外 DoH；官方文档未列出这两个字段，实际是否被 Stash 内核识别需实测。`nameserver-policy` 保留直连/中国规则集、`geosite:cn`、`+.cn`、`+.snssdk.com` 走国内 DNS 作为规则匹配阶段的兜底；无 `fallback`。若 `direct-nameserver` 被忽略，Apple/Microsoft/游戏组直连或 `GEOIP,CN` 兜底直连的域名会走境外默认 DNS；若生效，则判定直连后再用国内 DNS 解析。`dns.alidns.com` 会被 `MyBlockAds` 规则 `REJECT-DROP`，因此国内 DoH 改用阿里 IP 端点。
- 事件脚本（仅 Stash 版）：`network-changed` 按 SSID 自动切 direct/rule（在家直连、隧道不断、改写照常）；SSID 入口在 App 本地覆写的 `argument`，见 `docs/stash-ssid-setup.md`。
- `Airport1` 加 `path: ./providers/Airport1.yaml`；机场 URL 仍是占位 `机场链接1`。
- 锚点暂未展开（等实际导入结果）。

## mihomo 版同步修复（`yaml/Clash_SMART_OCD.yaml`）

- 保留 mihomo 专有字段（`tun`/`sniffer`/`listeners`/`geox-url`/`lgbm-*`/smart 参数等）与 `policy-priority`（mihomo 中 `>1` 提高优先级，`0.4/0.65` 是降权，方向正确）。
- 删除死锚点/死组与 TikTok 分流；`🎯 直连` 引用改为 `DIRECT`；`🐟 漏网之鱼` 改 `select`。
- 同步新增 `games` 规则集与 `🎮 游戏平台` 组。
- CN 分流：`GEOSITE,cn,DIRECT` 放在 Global 之后、ChinaMax 之前；末尾 `GEOIP,CN,DIRECT` 不带 `no-resolve` 兜底，其余 IP 规则保留。
- 接线 `ai_custom`；`Airport1` 加 `path`。
- `external-controller` 与 `dns.listen` 改绑 `127.0.0.1`；`default-nameserver` 改公共 DNS；`fake-ip-filter` 加静态兜底。
- 删除顶层 `udp`（mihomo 无此配置项；`listeners` 内的 `udp: true` 保留）。

## 验证清单

1. YAML 解析：`python -c "import yaml; yaml.safe_load(open(...))"`。
2. 引用完整性：组引用、`RULE-SET` 指向的规则集、规则目标都存在。
3. Rule-Hub 校验：
   ```js
   const e = require('./stash-engine.js');
   e.validateStashYaml(fs.readFileSync('yaml/Stash_SMART_OCD.yaml','utf8'), {outputMode:'config'});
   ```
   期望 `ok: true`、`errors: []`、`warnings: []`。
4. 远程资源抽检：MRS 文件是 zstd 帧（`28 b5 2f fd`），URL 返回 200/206。
