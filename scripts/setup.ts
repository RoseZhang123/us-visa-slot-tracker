#!/usr/bin/env ts-node
/**
 * Interactive setup wizard. Generates .env from prompts.
 * Run via: yarn setup
 */
import fs from 'fs';
import path from 'path';
import prompts from 'prompts';

type Country = {
  code: string;
  label: string;
  cities: string[];
};

const COUNTRIES: Country[] = [
  { code: 'en-ca', label: '🇨🇦 加拿大 (Canada)', cities: ['Calgary', 'Halifax', 'Montreal', 'Ottawa', 'Quebec', 'Toronto', 'Vancouver'] },
  { code: 'en-cn', label: '🇨🇳 中国 (China)', cities: ['Beijing', 'Chengdu', 'Guangzhou', 'Shanghai', 'Shenyang'] },
  { code: 'en-jp', label: '🇯🇵 日本 (Japan)', cities: ['Tokyo', 'Osaka', 'Naha'] },
  { code: 'en-kr', label: '🇰🇷 韩国 (Korea)', cities: ['Seoul'] },
  { code: 'en-br', label: '🇧🇷 巴西 (Brazil)', cities: [] },
  { code: 'en-mx', label: '🇲🇽 墨西哥 (Mexico)', cities: [] },
  { code: 'en-in', label: '🇮🇳 印度 (India)', cities: [] },
];

const onCancel = () => {
  console.log('\n取消。.env 未修改。');
  process.exit(1);
};

function todayPlusDays(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

function isValidYmd(v: string): true | string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) return '格式 YYYY-MM-DD';
  const d = new Date(`${v}T00:00:00Z`);
  if (isNaN(d.getTime())) return '不是合法日期';
  // Catch lenient parsing: e.g. 2026-11-31 becomes 2026-12-01
  if (d.toISOString().slice(0, 10) !== v) return `${v} 不是真实存在的日期`;
  return true;
}

function escapeEnvValue(v: string): string {
  // Preserve as-is unless contains special chars (newlines, quotes).
  if (/["\n]/.test(v)) {
    return `"${v.replace(/"/g, '\\"')}"`;
  }
  return v;
}

async function main() {
  const envPath = path.join(process.cwd(), '.env');

  console.log('');
  console.log('  Visa Appointment Tracker — Setup');
  console.log('  ────────────────────────────────');
  console.log('');

  if (fs.existsSync(envPath)) {
    const { overwrite } = await prompts(
      {
        type: 'confirm',
        name: 'overwrite',
        message: `.env 已存在 (${envPath})。覆盖？`,
        initial: false,
      },
      { onCancel }
    );
    if (!overwrite) {
      console.log('已取消。');
      process.exit(0);
    }
  }

  // 1) 国家
  const { countryIdx } = await prompts(
    {
      type: 'select',
      name: 'countryIdx',
      message: '你在哪个国家面签？',
      choices: [...COUNTRIES.map((c, i) => ({ title: c.label, value: i })), { title: '其他（自定义代码）', value: -1 }],
      initial: 0,
    },
    { onCancel }
  );

  let country: Country;
  if (countryIdx === -1) {
    const { customCode } = await prompts(
      {
        type: 'text',
        name: 'customCode',
        message: 'Location code (例 en-de):',
        validate: (v: string) => /^[a-z]{2}-[a-z]{2}$/.test(v) || '格式应为 xx-xx',
      },
      { onCancel }
    );
    country = { code: customCode, label: customCode, cities: [] };
  } else {
    country = COUNTRIES[countryIdx];
  }

  // 2) 城市过滤
  let facilities: string[] = [];
  if (country.cities.length) {
    const result = await prompts(
      {
        type: 'multiselect',
        name: 'facilities',
        message: '选择要监控的城市（空格切换；不选 = 监控全部）：',
        choices: country.cities.map((c) => ({ title: c, value: c })),
        hint: '↑↓ 移动，space 选/取消，回车确认',
        instructions: false,
      },
      { onCancel }
    );
    facilities = result.facilities || [];
  } else {
    const { custom } = await prompts(
      {
        type: 'text',
        name: 'custom',
        message: '城市过滤（逗号分隔；留空 = 全部）：',
        initial: '',
      },
      { onCancel }
    );
    facilities = custom.split(',').map((s: string) => s.trim()).filter(Boolean);
  }

  // 3) Visa Info 登录信息
  const visaCreds = await prompts(
    [
      { type: 'text', name: 'email', message: 'US Visa Info 邮箱：', validate: (v: string) => /@/.test(v) || '邮箱格式不对' },
      { type: 'password', name: 'password', message: 'US Visa Info 密码：' },
      {
        type: 'text',
        name: 'groupId',
        message: 'Group ID（登录后 URL 中间数字）：',
        validate: (v: string) => /^\d+$/.test(v) || '只能是数字',
      },
    ],
    { onCancel }
  );

  // 4) 日期范围
  const dateRange = await prompts(
    [
      {
        type: 'text',
        name: 'minDate',
        message: '能接受的最早日期 (YYYY-MM-DD)：',
        initial: todayPlusDays(0),
        validate: isValidYmd,
      },
      {
        type: 'text',
        name: 'maxDate',
        message: '能接受的最晚日期 (YYYY-MM-DD)：',
        initial: todayPlusDays(180),
        validate: isValidYmd,
      },
    ],
    { onCancel }
  );

  // 5) Twilio
  console.log('');
  console.log('  Twilio（语音电话通知）— Console: https://console.twilio.com/');
  console.log('');
  const twilio = await prompts(
    [
      {
        type: 'text',
        name: 'sid',
        message: 'Twilio Account SID（AC 开头 34 位）：',
        validate: (v: string) => /^AC[a-f0-9]{32}$/i.test(v) || 'SID 应为 AC + 32 位',
      },
      { type: 'password', name: 'token', message: 'Twilio Auth Token：' },
      {
        type: 'text',
        name: 'from',
        message: 'Caller number（Twilio 给你的号码，带 +）：',
        validate: (v: string) => /^\+\d{6,15}$/.test(v) || '应为 + 开头的国际格式',
      },
      {
        type: 'text',
        name: 'to',
        message: '你的接电话号码（带 +；试用账号需先 Verified Caller IDs 验证此号）：',
        validate: (v: string) => /^\+\d{6,15}$/.test(v) || '应为 + 开头的国际格式',
      },
    ],
    { onCancel }
  );

  // 6) 写 .env
  const lines = [
    'NODE_ENV=production',
    'VERBOSE=true',
    'DEFAULT_PUPPETEER_TIMEOUT=5000',
    '',
    '# Visa Info',
    `VISA_LOCATION=${country.code}`,
    `VISA_EMAIL=${escapeEnvValue(visaCreds.email)}`,
    `VISA_PASSWORD=${escapeEnvValue(visaCreds.password)}`,
    `VISA_GROUP_ID=${visaCreds.groupId}`,
    `VISA_FACILITIES=${facilities.join(',')}`,
    `VISA_MIN_DATE=${dateRange.minDate}`,
    `VISA_MAX_DATE=${dateRange.maxDate}`,
    'VISA_NOTIFICATION_LANG=en-US',
    '',
    '# Twilio',
    `TWILIO_SID=${twilio.sid}`,
    `TWILIO_TOKEN=${escapeEnvValue(twilio.token)}`,
    `TWILIO_FROM=${twilio.from}`,
    `TWILIO_TO=${twilio.to}`,
    '',
  ];

  fs.writeFileSync(envPath, lines.join('\n'));

  console.log('');
  console.log(`  ✓ 写入 ${envPath}`);
  console.log('');
  console.log('  下一步：');
  console.log('    yarn build              # 编译');
  console.log('    yarn start              # 生产模式（headless + cron）');
  console.log('    caffeinate -i yarn start # macOS 长跑，防睡眠');
  console.log('');
  if (facilities.length === 0) {
    console.log(`  ⚠️  没设城市过滤 → 监控 ${country.label} 所有城市`);
  } else {
    console.log(`  📍 监控城市：${facilities.join(', ')}`);
  }
  console.log('  💡 Twilio 试用账号会有 "press any key" 前缀，付费可去掉（充值 $20）。');
  console.log('');
}

main().catch((e) => {
  console.error('Setup 失败：', e);
  process.exit(1);
});
