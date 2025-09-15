import type { LanguageToolRequest, LanguageToolResponse, HealthStatus } from '../../types/languagetool.js';
import { StorageManager } from './storage.js';

export class LanguageToolClient {
  private healthStatus: HealthStatus = {
    status: 'offline',
    lastCheck: 0,
    retryCount: 0
  };

  private healthCheckInterval: NodeJS.Timeout | null = null;
  private requestQueues = new Map<string, AbortController>();

  constructor() {
    this.startHealthCheck();
  }

  async checkText(text: string, editorId: string, requestId: string): Promise<LanguageToolResponse | null> {
    if (text.length > 20000) {
      throw new Error('Text too long');
    }

    const settings = await StorageManager.get();
    
    // Cancel any existing request for this editor
    const existingController = this.requestQueues.get(editorId);
    if (existingController) {
      existingController.abort();
    }

    const controller = new AbortController();
    this.requestQueues.set(editorId, controller);

    try {
      const disabledRules = await StorageManager.getDisabledRulesString();
      
      const requestBody: LanguageToolRequest = {
        text,
        language: settings.language === 'auto' ? 'auto' : settings.language,
        disabledRules: disabledRules || undefined,
        userAgent: 'Grammare Free Extension'
      };

      const formData = new URLSearchParams();
      Object.entries(requestBody).forEach(([key, value]) => {
        if (value !== undefined) {
          formData.append(key, value.toString());
        }
      });

      const headers: Record<string, string> = {
        'Content-Type': 'application/x-www-form-urlencoded',
      };

      if (settings.auth.headerName && settings.auth.headerValue) {
        headers[settings.auth.headerName] = settings.auth.headerValue;
      }

      const response = await this.fetchWithRetry(
        `${settings.ltUrl}/v2/check`,
        {
          method: 'POST',
          headers,
          body: formData.toString(),
          signal: controller.signal
        },
        3
      );

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const result = await response.json() as LanguageToolResponse;
      
      // Update health status on successful request
      this.healthStatus = {
        status: 'healthy',
        lastCheck: Date.now(),
        retryCount: 0
      };

      return result;
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') {
        return null; // Request was cancelled
      }
      
      // Update health status on error
      this.healthStatus.retryCount++;
      this.healthStatus.status = this.healthStatus.retryCount > 1 ? 'degraded' : 'offline';
      this.healthStatus.lastCheck = Date.now();
      this.healthStatus.error = error instanceof Error ? error.message : 'Unknown error';
      
      throw error;
    } finally {
      this.requestQueues.delete(editorId);
    }
  }

  private async fetchWithRetry(
    url: string,
    options: RequestInit,
    maxRetries: number
  ): Promise<Response> {
    let lastError: Error | null = null;
    
    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      try {
        const response = await fetch(url, options);
        
        // Don't retry on client errors (4xx) except 429
        if (response.status >= 400 && response.status < 500 && response.status !== 429) {
          return response;
        }
        
        // Retry on server errors (5xx) and 429
        if (response.status >= 500 || response.status === 429) {
          if (attempt === maxRetries) {
            return response;
          }
          
          // Exponential backoff with jitter
          const delay = Math.min(1000 * Math.pow(2, attempt) + Math.random() * 1000, 10000);
          await new Promise(resolve => setTimeout(resolve, delay));
          continue;
        }
        
        return response;
      } catch (error) {
        lastError = error as Error;
        
        if (attempt === maxRetries) {
          break;
        }
        
        // Exponential backoff with jitter
        const delay = Math.min(1000 * Math.pow(2, attempt) + Math.random() * 1000, 10000);
        await new Promise(resolve => setTimeout(resolve, delay));
      }
    }
    
    throw lastError || new Error('Request failed after retries');
  }

  private startHealthCheck(): void {
    this.healthCheckInterval = setInterval(async () => {
      await this.performHealthCheck();
    }, 30000); // Check every 30 seconds
  }

  private async performHealthCheck(): Promise<void> {
    try {
      const settings = await StorageManager.get();
      const response = await fetch(`${settings.ltUrl}/v2/languages`, {
        method: 'GET',
        signal: AbortSignal.timeout(5000) // 5 second timeout
      });

      if (response.ok) {
        this.healthStatus = {
          status: 'healthy',
          lastCheck: Date.now(),
          retryCount: 0
        };
      } else {
        this.healthStatus = {
          status: 'degraded',
          lastCheck: Date.now(),
          retryCount: this.healthStatus.retryCount + 1,
          error: `HTTP ${response.status}`
        };
      }
    } catch (error) {
      this.healthStatus = {
        status: 'offline',
        lastCheck: Date.now(),
        retryCount: this.healthStatus.retryCount + 1,
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }

    // Update badge color
    this.updateBadge();
  }

  private updateBadge(): void {
    const colors = {
      healthy: '#4CAF50',
      degraded: '#FF9800',
      offline: '#F44336'
    };

    chrome.action.setBadgeText({ text: '' });
    chrome.action.setBadgeBackgroundColor({ color: colors[this.healthStatus.status] });
  }

  getHealthStatus(): HealthStatus {
    return { ...this.healthStatus };
  }

  destroy(): void {
    if (this.healthCheckInterval) {
      clearInterval(this.healthCheckInterval);
    }
    
    // Cancel all pending requests
    this.requestQueues.forEach(controller => controller.abort());
    this.requestQueues.clear();
  }
}
