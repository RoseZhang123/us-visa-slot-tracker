# US Visa Slot Tracker

📖 **English** · [中文](README.zh-CN.md)

Watches [US Visa Info](https://ais.usvisa-info.com/) every 15 minutes for earlier appointment slots in your country/city, then calls you via Twilio when one shows up. **Does not auto-reschedule.**

Works for **any non-immigrant visa** (B1/B2 tourist, F1 student, H1B/H4 work, J1 exchange, L1 transfer, O1, etc.) — the URL path is `/niv/...` and the scraper just reads your group's available dates regardless of visa class.

> Forked from [dhyegocalota/visa-appointment-tracker](https://github.com/dhyegocalota/visa-appointment-tracker). This fork: Node 20+/Apple Silicon compat, configurable city filter, `yarn setup` wizard, headless-mode 403 fix.

---

## Quick Start

```bash
git clone <repo>
cd us-visa-slot-tracker
yarn install
yarn setup                  # interactive wizard generates .env
yarn build
caffeinate -i yarn start    # macOS long-run, prevents sleep
```

## Prerequisites

- Node ≥ 18 (tested on Node 20–25)
- [US Visa Info](https://ais.usvisa-info.com/) account + Group ID (after login, URL contains `/niv/schedule/XXXX/...`)
- [Twilio](https://www.twilio.com/try-twilio) account + a Caller number (trial works, but call has "press any key" prefix — top up $20 to remove)

## Configuration

`yarn setup` generates `.env` for you. To edit manually, here are all supported variables:

### Runtime

| Variable | Required | Default | Description |
|---|---|---|---|
| `NODE_ENV` | No | `development` | `production` = headless Chromium + pm2 daemon. `development` = visible window + nodemon hot-reload |
| `VERBOSE` | No | `false` | `true` to log full execution metadata |
| `DEFAULT_PUPPETEER_TIMEOUT` | No | `5000` | Puppeteer wait-for-selector timeout in ms. Bump to `15000` on slow networks |

### Visa Info

| Variable | Required | Default | Description |
|---|---|---|---|
| `VISA_LOCATION` | **Yes** | — | Country code like `en-ca`, `en-cn`. See [Locations](#supported-locations) |
| `VISA_EMAIL` | **Yes** | — | US Visa Info account email |
| `VISA_PASSWORD` | **Yes** | — | US Visa Info account password |
| `VISA_GROUP_ID` | **Yes** | — | Numeric Group ID from URL `/niv/schedule/XXXX/...` |
| `VISA_FACILITIES` | No | (all) | Comma-separated city names, case-insensitive substring match. Empty = monitor all. Example: `Vancouver` or `Beijing,Shanghai` |
| `VISA_MIN_DATE` | No | first day of current month | `YYYY-MM-DD`. Earliest date you'd accept |
| `VISA_MAX_DATE` | No | last day of current month | `YYYY-MM-DD`. Latest date you'd accept. **Tip:** set to "1 day before current earliest slot" so you only get called for truly earlier dates |
| `VISA_CRON` | No | `*/15 * * * *` | Cron expression. **Don't go below 15 min** — triggers soft-ban |
| `VISA_NOTIFICATION_MESSAGE` | No | (English template) | [Eta](https://eta.js.org/) template. Variable `<%= it.totalOfAvailableDates %>` = match count |
| `VISA_NOTIFICATION_LANG` | No | `en-US` | Twilio voice language: `en-US`, `zh-CN`, `es-MX`, etc. (full list in [Twilio docs](https://www.twilio.com/docs/voice/twiml/say#attributes-language)) |

### Twilio

| Variable | Required | Default | Description |
|---|---|---|---|
| `TWILIO_SID` | **Yes** | — | `AC` + 32 hex chars (Console → Account Info) |
| `TWILIO_TOKEN` | **Yes** | — | Auth Token (Console → Account Info, click Show) |
| `TWILIO_FROM` | **Yes** | — | Caller number, e.g. `+15722319558` (Console → Phone Numbers → Active) |
| `TWILIO_TO` | **Yes** | — | Your phone, e.g. `+18324888623`. **Trial accounts:** must be in Verified Caller IDs first |

## Supported Locations

| Code | Country | Cities (substring match in `VISA_FACILITIES`) |
|---|---|---|
| `en-ca` | 🇨🇦 Canada | Calgary, Halifax, Montreal, Ottawa, Quebec, Toronto, Vancouver |
| `en-cn` | 🇨🇳 China | Beijing, Chengdu, Guangzhou, Shanghai, Shenyang |
| `en-jp` | 🇯🇵 Japan | Tokyo, Osaka, Naha |
| `en-kr` | 🇰🇷 Korea | Seoul |
| `en-br` | 🇧🇷 Brazil | (multiple, picked by wizard) |
| `en-mx` | 🇲🇽 Mexico | (multiple) |
| `en-in` | 🇮🇳 India | (multiple) |
| Other | — | Find your code: log in, look at the URL `ais.usvisa-info.com/{this-part}/niv/...` |

## Commands

| Command | Purpose |
|---|---|
| `yarn setup` | Interactive `.env` generator |
| `yarn build` | Compile TS → `dist/` |
| `yarn start` | Production (headless + pm2 + cron) |
| `yarn serve` | Dev (visible Chromium + nodemon) |

## Long-run

```bash
caffeinate -i yarn start
```

`-i` blocks idle sleep. **Closing the lid still sleeps** — for closed-lid running, install [Amphetamine](https://apps.apple.com/us/app/amphetamine/id937984704), or run on AC power with "sleep on lid close" disabled in System Settings.

## Troubleshooting

- **`You do not have permission to access that account`** → Wrong `VISA_GROUP_ID`. Re-copy from the URL of your active group.
- **`Consulate available dates list is empty. Did you get soft-banned?`** → Polled too often (`VISA_CRON` below 15 min). Stop, wait 5 hours, then restart.
- **Phone says "press any key to execute your code"** → Twilio trial prefix. Upgrade ($20 prepaid) to remove.
- **`403 Forbidden` during sign-in** → US Visa Info blocked the User-Agent. Already patched in this fork by spoofing a normal Chrome UA via `setUserAgent`. If you see it on a fresh clone, re-pull.
- **Chromium `bad CPU type` on Apple Silicon** → Old `puppeteer 12` issue, fixed in this fork (using `puppeteer 22` with native arm64 binary).

## License

MIT (inherited from upstream).
