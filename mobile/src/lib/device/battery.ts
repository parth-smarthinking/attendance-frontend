import * as Battery from 'expo-battery';

/**
 * Phone battery as a whole percent (0-100), sent with every punch and location reading. Admins see it, for example
 * to tell "battery died" from "switched off". Never shown to the employee. Undefined when the phone can't say.
 */
export async function batteryPct(): Promise<number | undefined> {
  try {
    const level = await Battery.getBatteryLevelAsync();
    return level >= 0 ? Math.round(level * 100) : undefined;
  } catch {
    return undefined;
  }
}
