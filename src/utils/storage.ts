import { createDefaultRoster, DEFAULT_BADGE_LOGO_URL } from '../game/sampleRoster';
import { RosterConfig } from '../game/types';

const STORAGE_KEY = 'ceroc_christmas_tree_match_roster_v1';

export function loadRosterConfig(): RosterConfig {
  const defaults = createDefaultRoster();
  if (typeof window === 'undefined') return defaults;

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<RosterConfig>;
    if (
      !Array.isArray(parsed.teachers) ||
      !Array.isArray(parsed.trees) ||
      parsed.teachers.length < 2 ||
      parsed.trees.length < 2
    ) {
      return defaults;
    }
    return {
      teachers: parsed.teachers,
      trees: parsed.trees,
      badgeLogoUrl:
        typeof parsed.badgeLogoUrl === 'string' && parsed.badgeLogoUrl.trim()
          ? parsed.badgeLogoUrl
          : DEFAULT_BADGE_LOGO_URL,
    };
  } catch {
    return defaults;
  }
}

export function saveRosterConfig(config: RosterConfig): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export function resetRosterConfig(): RosterConfig {
  const defaults = createDefaultRoster();
  saveRosterConfig(defaults);
  return defaults;
}
