// Stash 事件脚本：按 Wi-Fi SSID 自动切换 直连/规则 模式
// 触发：event.script 绑定 network-changed（见 yaml/Stash_SMART_OCD.yaml）
//
// SSID 输入入口（不用改本文件）：
//   Stash App → 覆写 → 本地覆写里设置 event.script[].argument，
//   多个 SSID 用逗号分隔，例如 'HomeWiFi_5G,HomeWiFi_2.4G'
//   详见 docs/stash-ssid-setup.md
//
// 行为：
//   连上列表内的 Wi-Fi → mode=direct（隧道不断，改写/MITM 照常，出站全直连）
//   其他网络（别的 Wi-Fi / 蜂窝）→ mode=rule
//   手动切到 global 模式时不干预，尊重手动选择

if (typeof $event === 'undefined' || $event.name !== 'network-changed') {
  $done()
}

// 持久化存储优先（预留给快捷指令/API 写入），其次 argument
const raw = $persistentStore.read('home_ssids') || $argument || ''
const homeSSIDs = raw.split(/[,，;；\s]+/).filter(Boolean)

const { ssid, interface: iface } = $event.data
const atHome = Boolean(ssid) && homeSSIDs.includes(ssid)
const target = atHome ? 'direct' : 'rule'

const cur = await $httpAPI('GET', '/configs')
const curMode = String(cur.mode || '').toLowerCase()

// 手动全局代理不干预；其余只在模式需要变化时写入
if (curMode === 'global') {
  console.log(`[ssid-mode] ${iface} SSID=${ssid || '(无)'}：当前 global，跳过`)
} else if (curMode !== target) {
  await $httpAPI('PATCH', '/configs', { mode: target })
  console.log(`[ssid-mode] ${iface} SSID=${ssid || '(无)'}：${curMode} → ${target}`)
} else {
  console.log(`[ssid-mode] ${iface} SSID=${ssid || '(无)'}：保持 ${target}`)
}

$done()