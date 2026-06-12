import winston, { Logger } from 'winston';
import { TransformableInfo } from 'logform';
import safeStringify from 'safe-stable-stringify';
import WorkflowExecutionState from '@/workflow-execution-state';
import { Config } from '@/types';

export default function buildDefaultLogger(): Logger {
  return winston.createLogger({
    level: 'debug',
    format: winston.format.combine(
      winston.format.colorize(),
      winston.format.metadata(),
      winston.format.timestamp(),
      winston.format.printf((logInfo) => {
        const messageParts = buildLogMessagePartsFromInfo(logInfo);
        const verboseMessageParts = buildVerboseLogMessagePartsFromInfo(logInfo);
        const message = [...messageParts, ...verboseMessageParts].join(' ');

        return message;
      })
    ),
    transports: [new winston.transports.Console()],
  });
}

export function buildLogMessagePartsFromInfo(logInfo: TransformableInfo): string[] {
  const { level, message, timestamp } = logInfo;
  const metadata = (logInfo.metadata ?? {}) as Record<string, unknown>;
  const executionState = metadata.executionState as WorkflowExecutionState | undefined;

  if (executionState?.hasInitialized()) {
    const executionStateLabel = executionState.buildLoggerLabel(logInfo);
    return [String(timestamp ?? ''), `${level}:`, String(executionStateLabel ?? ''), String(message ?? '')];
  }

  return [String(timestamp ?? ''), `${level}:`, String(message ?? '')];
}

export function buildVerboseLogMessagePartsFromInfo(logInfo: TransformableInfo): string[] {
  const metadata = (logInfo.metadata ?? {}) as Record<string, unknown>;
  const config = metadata.config as Config | undefined;

  if (config?.isVerbose) {
    return [safeStringify(metadata) ?? ''];
  }

  return [];
}
