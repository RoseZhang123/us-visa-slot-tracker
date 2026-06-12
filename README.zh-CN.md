# US Visa Slot Tracker

📖 [English](README.md) · **中文**

每 15 分钟扫一次 [US Visa Info](https://ais.usvisa-info.com/) 你所在国家/城市的可用档期，发现更早的就 Twilio 打电话叫你。**不会自动改约。**

**对任何非移民签证都适用**（B1/B2 旅游商务、F1 学生、H1B/H4 工作、J1 交换、L1 公司内调、O1 等）—— URL 路径是 `/niv/...`，脚本只读 group 下的 available dates，不区分签证类型。

> Fork 自 [dhyegocalota/visa-appointment-tracker](https://github.com/dhyegocalota/visa-appointment-tracker)。本分叉：兼容 Node 20+ / Apple Silicon，城市过滤可配置，含 `yarn setup` 向导，修复 headless 模式 403。

---

## 快速开始

```bash
git clone <repo>
cd us-visa-slot-tracker
yarn install
yarn setup                  # 交互式问答生成 .env
yarn build
caffeinate -i yarn start    # macOS 长跑，防睡眠
```

## 前置

- Node ≥ 18（已在 Node 20–25 验证）
- [US Visa Info](https://ais.usvisa-info.com/) 账号 + Group ID（登录后看 URL `/niv/schedule/XXXX/...`）
- [Twilio](https://www.twilio.com/try-twilio) 账号 + 一个 Caller number（试用够用，但有 "press any key" 前缀，充值 $20 可去掉）

## 配置

`yarn setup` 自动生成 `.env`。要手动编辑，下面是所有支持的环境变量：

### 运行模式

| 变量 | 必填 | 默认值 | 说明 |
|---|---|---|---|
| `NODE_ENV` | 否 | `development` | `production` = headless Chromium + pm2 守护；`development` = 可见窗口 + nodemon 热重载 |
| `VERBOSE` | 否 | `false` | `true` 打印完整执行 metadata |
| `DEFAULT_PUPPETEER_TIMEOUT` | 否 | `5000` | Puppeteer 等元素的超时（ms）。慢网络改 `15000` |

### Visa Info

| 变量 | 必填 | 默认值 | 说明 |
|---|---|---|---|
| `VISA_LOCATION` | **是** | — | 国家代码如 `en-ca`、`en-cn`。见 [支持的国家](#支持的国家) |
| `VISA_EMAIL` | **是** | — | US Visa Info 登录邮箱 |
| `VISA_PASSWORD` | **是** | — | US Visa Info 登录密码 |
| `VISA_GROUP_ID` | **是** | — | URL `/niv/schedule/XXXX/...` 中间那串数字 |
| `VISA_FACILITIES` | 否 | （全部）| 逗号分隔的城市名，不区分大小写、子串匹配。留空 = 监控全部。例：`Vancouver` 或 `Beijing,Shanghai` |
| `VISA_MIN_DATE` | 否 | 本月第一天 | `YYYY-MM-DD`。能接受的最早日期 |
| `VISA_MAX_DATE` | 否 | 本月最后一天 | `YYYY-MM-DD`。能接受的最晚日期。**技巧：** 设成"当前最早档期前 1 天"，这样只在真的有更早的日期时才被叫 |
| `VISA_CRON` | 否 | `*/15 * * * *` | Cron 表达式。**不要低于 15 分钟** —— 会触发软封禁 |
| `VISA_NOTIFICATION_MESSAGE` | 否 | （英文模板） | [Eta](https://eta.js.org/) 模板。变量 `<%= it.totalOfAvailableDates %>` = 匹配数量 |
| `VISA_NOTIFICATION_LANG` | 否 | `en-US` | Twilio 播报语音的语言：`en-US`、`zh-CN`、`es-MX` 等（完整列表见 [Twilio 文档](https://www.twilio.com/docs/voice/twiml/say#attributes-language)） |

### Twilio

| 变量 | 必填 | 默认值 | 说明 |
|---|---|---|---|
| `TWILIO_SID` | **是** | — | `AC` + 32 位 hex（Console → Account Info）|
| `TWILIO_TOKEN` | **是** | — | Auth Token（Console → Account Info，点 Show）|
| `TWILIO_FROM` | **是** | — | Twilio 拨出号码，如 `+15722319558`（Console → Phone Numbers → Active）|
| `TWILIO_TO` | **是** | — | 你的接电话号码，如 `+18324888623`。**试用账号必须先在 Verified Caller IDs 验证此号** |

## 支持的国家

| Code | 国家 | 城市（`VISA_FACILITIES` 子串匹配） |
|---|---|---|
| `en-ca` | 🇨🇦 加拿大 | Calgary, Halifax, Montreal, Ottawa, Quebec, Toronto, Vancouver |
| `en-cn` | 🇨🇳 中国 | Beijing, Chengdu, Guangzhou, Shanghai, Shenyang |
| `en-jp` | 🇯🇵 日本 | Tokyo, Osaka, Naha |
| `en-kr` | 🇰🇷 韩国 | Seoul |
| `en-br` | 🇧🇷 巴西 | （多个，wizard 里选）|
| `en-mx` | 🇲🇽 墨西哥 | （多个）|
| `en-in` | 🇮🇳 印度 | （多个）|
| 其他 | — | 找你的代码：登录后看 URL `ais.usvisa-info.com/{这一段}/niv/...` |

## 命令

| 命令 | 用途 |
|---|---|
| `yarn setup` | 交互式生成 `.env` |
| `yarn build` | 编译 TS → `dist/` |
| `yarn start` | 生产模式（headless + pm2 + cron）|
| `yarn serve` | 开发模式（可见 Chromium + nodemon）|

## 长跑

```bash
caffeinate -i yarn start
```

`-i` 防系统空闲睡眠。**合盖会睡** —— 要合盖跑装 [Amphetamine](https://apps.apple.com/us/app/amphetamine/id937984704)，或外接电源 + 系统设置里关 "合盖时睡眠"。

## 排错

- **`You do not have permission to access that account`** → `VISA_GROUP_ID` 错了。从你 active group 的 URL 里重新复制。
- **`Consulate available dates list is empty. Did you get soft-banned?`** → 轮太勤被软封（`VISA_CRON` 低于 15 分钟）。停了，等 5 小时再启。
- **电话里听到 "press any key to execute your code"** → Twilio 试用前缀。充值 $20 升级即可去掉。
- **sign-in 时 `403 Forbidden`** → US Visa Info 封了 User-Agent。本分叉已用 `setUserAgent` spoof 正常 Chrome UA 修好。新 clone 看到这个就重新 pull。
- **Chromium `bad CPU type`（Apple Silicon）** → 旧 `puppeteer 12` 问题，本分叉升级到 `puppeteer 22` arm64 原生 binary 后已解决。

## License

MIT（继承上游）。
