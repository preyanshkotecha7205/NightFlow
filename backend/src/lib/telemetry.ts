type TelemetryLevel = 'info' | 'warn' | 'error';

export const logTelemetry = (event: string, payload: Record<string, unknown> = {}, level: TelemetryLevel = 'info') => {
  const entry = {
    level,
    event,
    timestamp: new Date().toISOString(),
    ...payload,
  };

  if (level === 'error') {
    console.error(JSON.stringify(entry));
    return;
  }

  if (level === 'warn') {
    console.warn(JSON.stringify(entry));
    return;
  }

  console.info(JSON.stringify(entry));
};

