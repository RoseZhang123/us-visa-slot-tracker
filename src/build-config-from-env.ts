import dotenv from 'dotenv';
import { Config, Env } from '@/types';

dotenv.config();

export default function buildConfigFromEnv(): Config {
  return {
    env: buildConfigEnvFromEnv(),
    isVerbose: buildConfigIsVerboseFromEnv(),
    defaultPuppeteerTimeout: buildConfigDefaultPuppeteerTimeoutFromEnv(),
    workflows: {
      getAvailableAppointmentConsulates: buildWorkflowConfig(),
    },
  };
}

export function buildConfigEnvFromEnv(): Env {
  return process.env.NODE_ENV === 'production' ? Env.PRODUCTION : Env.DEVELOPMENT;
}

export function buildConfigIsVerboseFromEnv(): boolean {
  if (process.env.VERBOSE) {
    return Boolean(JSON.parse(process.env.VERBOSE.toLowerCase()));
  }
  return false;
}

export function buildConfigDefaultPuppeteerTimeoutFromEnv(): number {
  if (process.env.DEFAULT_PUPPETEER_TIMEOUT) {
    return parseInt(process.env.DEFAULT_PUPPETEER_TIMEOUT);
  }
  return 5000;
}

function assertValidYmd(name: string, v: string): void {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) {
    throw new Error(`${name}="${v}" 格式错误。应为 YYYY-MM-DD。`);
  }
  const d = new Date(`${v}T00:00:00Z`);
  if (isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== v) {
    throw new Error(`${name}="${v}" 不是真实存在的日期（例如 2026-11-31 不存在；11 月只有 30 天）。`);
  }
}

function buildWorkflowConfig(): any {
  // Back-compat: if old monolithic JSON env var still set, honor it.
  if (process.env.GET_AVAILABLE_APPOINTMENT_CONSULATES_WORKFLOW_CONFIG_IN_JSON) {
    return JSON.parse(process.env.GET_AVAILABLE_APPOINTMENT_CONSULATES_WORKFLOW_CONFIG_IN_JSON);
  }

  const cfg: Record<string, any> = {};
  const e = process.env;

  if (e.VISA_CRON) cfg.cronExpression = e.VISA_CRON;
  if (e.VISA_LOCATION) cfg.visaSystemLocation = e.VISA_LOCATION;
  if (e.VISA_EMAIL) cfg.visaCredentialsEmail = e.VISA_EMAIL;
  if (e.VISA_PASSWORD) cfg.visaCredentialsPassword = e.VISA_PASSWORD;
  if (e.VISA_GROUP_ID) cfg.visaGroupId = e.VISA_GROUP_ID;
  if (e.VISA_FACILITIES) {
    cfg.visaFacilities = e.VISA_FACILITIES.split(',').map((s) => s.trim()).filter(Boolean);
  }
  if (e.VISA_MIN_DATE) {
    assertValidYmd('VISA_MIN_DATE', e.VISA_MIN_DATE);
    cfg.visaMinAppointmentDate = e.VISA_MIN_DATE;
  }
  if (e.VISA_MAX_DATE) {
    assertValidYmd('VISA_MAX_DATE', e.VISA_MAX_DATE);
    cfg.visaMaxAppointmentDate = e.VISA_MAX_DATE;
  }
  if (cfg.visaMinAppointmentDate && cfg.visaMaxAppointmentDate) {
    if (cfg.visaMinAppointmentDate > cfg.visaMaxAppointmentDate) {
      throw new Error(
        `VISA_MIN_DATE (${cfg.visaMinAppointmentDate}) 不能晚于 VISA_MAX_DATE (${cfg.visaMaxAppointmentDate})`
      );
    }
  }
  if (e.VISA_NOTIFICATION_MESSAGE) cfg.visaNotificationMessage = e.VISA_NOTIFICATION_MESSAGE;
  if (e.VISA_NOTIFICATION_LANG) cfg.visaNotificationMessageLang = e.VISA_NOTIFICATION_LANG;
  if (e.TWILIO_SID) cfg.twilioAccountSid = e.TWILIO_SID;
  if (e.TWILIO_TOKEN) cfg.twilioAuthToken = e.TWILIO_TOKEN;
  if (e.TWILIO_FROM) cfg.twilioCallerNumber = e.TWILIO_FROM;
  if (e.TWILIO_TO) cfg.twilioReceiverNumber = e.TWILIO_TO;

  return cfg;
}
