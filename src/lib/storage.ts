import type { LanguageToolMatch } from '../../types/languagetool.js';

export interface StorageData {
  ltUrl: string;
  language: 'en-GB' | 'en-US' | 'auto';
  auth: {
    headerName?: string;
    headerValue?: string;
  };
  sites: { [host: string]: boolean };
  allowlist: string[];
  blocklist: string[];
  disabledRules: { [ruleId: string]: true };
  respectProxy: boolean;
  workMode: boolean;
  defaultAllowlist?: string[];
}

export const DEFAULT_STORAGE: StorageData = {
  ltUrl: 'http://localhost:8010',
  language: 'en-GB',
  auth: {},
  sites: {},
  allowlist: [],
  blocklist: [],
  disabledRules: {},
  respectProxy: true,
  workMode: false,
};

export class StorageManager {
  static async get(): Promise<StorageData> {
    const result = await chrome.storage.sync.get(DEFAULT_STORAGE);
    return result as StorageData;
  }

  static async set(data: Partial<StorageData>): Promise<void> {
    await chrome.storage.sync.set(data);
  }

  static async getSiteEnabled(host: string): Promise<boolean> {
    const data = await this.get();
    return data.sites[host] ?? true; // Default to enabled
  }

  static async setSiteEnabled(host: string, enabled: boolean): Promise<void> {
    const data = await this.get();
    data.sites[host] = enabled;
    await this.set({ sites: data.sites });
  }

  static async isDomainAllowed(host: string): Promise<boolean> {
    const data = await this.get();
    
    // Check blocklist first
    for (const pattern of data.blocklist) {
      if (this.matchesPattern(host, pattern)) {
        return false;
      }
    }
    
    // If allowlist is empty, allow all
    if (data.allowlist.length === 0) {
      return true;
    }
    
    // Check allowlist
    for (const pattern of data.allowlist) {
      if (this.matchesPattern(host, pattern)) {
        return true;
      }
    }
    
    return false;
  }

  private static matchesPattern(host: string, pattern: string): boolean {
    if (pattern.startsWith('*.')) {
      const domain = pattern.slice(2);
      return host === domain || host.endsWith('.' + domain);
    }
    return host === pattern;
  }

  static async addDisabledRule(ruleId: string): Promise<void> {
    const data = await this.get();
    data.disabledRules[ruleId] = true;
    await this.set({ disabledRules: data.disabledRules });
  }

  static async removeDisabledRule(ruleId: string): Promise<void> {
    const data = await this.get();
    delete data.disabledRules[ruleId];
    await this.set({ disabledRules: data.disabledRules });
  }

  static async exportSettings(): Promise<string> {
    const data = await this.get();
    return JSON.stringify(data, null, 2);
  }

  static async importSettings(json: string): Promise<void> {
    try {
      const data = JSON.parse(json);
      // Validate required fields
      if (typeof data.ltUrl === 'string' && typeof data.language === 'string') {
        await this.set(data);
      } else {
        throw new Error('Invalid settings format');
      }
    } catch (error) {
      throw new Error('Failed to parse settings: ' + (error as Error).message);
    }
  }

  static async getDisabledRulesString(): Promise<string> {
    const data = await this.get();
    return Object.keys(data.disabledRules).join(',');
  }
}
