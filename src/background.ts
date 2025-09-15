import type { LanguageToolResponse } from '../types/languagetool.js';
import { LanguageToolClient } from './lib/lt.js';
import { StorageManager } from './lib/storage.js';

interface CheckRequest {
  type: 'LT_CHECK';
  editorId: string;
  text: string;
  requestId: string;
}

interface CheckResponse {
  requestId: string;
  matches: any[];
  error?: string;
}

interface ToggleSiteRequest {
  type: 'TOGGLE_SITE';
  host: string;
  enabled: boolean;
}

interface GetStatusRequest {
  type: 'GET_STATUS';
}

interface StatusResponse {
  health: any;
  siteEnabled: boolean;
  host: string;
}

class BackgroundService {
  private ltClient: LanguageToolClient;
  private requestQueues = new Map<string, AbortController>();

  constructor() {
    this.ltClient = new LanguageToolClient();
    this.setupMessageListener();
    this.setupCommandListener();
  }

  private setupMessageListener(): void {
    chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
      this.handleMessage(message, sender, sendResponse);
      return true; // Keep message channel open for async response
    });
  }

  private setupCommandListener(): void {
    chrome.commands.onCommand.addListener((command) => {
      this.handleCommand(command);
    });
  }

  private async handleMessage(
    message: any,
    sender: chrome.runtime.MessageSender,
    sendResponse: (response?: any) => void
  ): Promise<void> {
    try {
      switch (message.type) {
        case 'LT_CHECK':
          await this.handleCheckRequest(message as CheckRequest, sendResponse);
          break;
          
        case 'TOGGLE_SITE':
          await this.handleToggleSite(message as ToggleSiteRequest, sendResponse);
          break;
          
        case 'GET_STATUS':
          await this.handleGetStatus(message as GetStatusRequest, sendResponse);
          break;
          
        case 'HEALTH_PING':
          await this.handleHealthPing(sendResponse);
          break;
          
        default:
          sendResponse({ error: 'Unknown message type' });
      }
    } catch (error) {
      console.error('Background service error:', error);
      sendResponse({ error: error instanceof Error ? error.message : 'Unknown error' });
    }
  }

  private async handleCheckRequest(
    request: CheckRequest,
    sendResponse: (response: CheckResponse) => void
  ): Promise<void> {
    try {
      // Cancel any existing request for this editor
      const existingController = this.requestQueues.get(request.editorId);
      if (existingController) {
        existingController.abort();
      }

      const controller = new AbortController();
      this.requestQueues.set(request.editorId, controller);

      try {
        const response = await this.ltClient.checkText(
          request.text,
          request.editorId,
          request.requestId
        );

        if (response) {
          sendResponse({
            requestId: request.requestId,
            matches: response.matches
          });
        } else {
          // Request was cancelled
          sendResponse({
            requestId: request.requestId,
            matches: []
          });
        }
      } catch (error) {
        if (error instanceof Error && error.name === 'AbortError') {
          // Request was cancelled
          sendResponse({
            requestId: request.requestId,
            matches: []
          });
        } else {
          throw error;
        }
      } finally {
        this.requestQueues.delete(request.editorId);
      }
    } catch (error) {
      sendResponse({
        requestId: request.requestId,
        matches: [],
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  }

  private async handleToggleSite(
    request: ToggleSiteRequest,
    sendResponse: (response: any) => void
  ): Promise<void> {
    await StorageManager.setSiteEnabled(request.host, request.enabled);
    
    // Notify content scripts to update their state
    const tabs = await chrome.tabs.query({ url: `*://${request.host}/*` });
    for (const tab of tabs) {
      if (tab.id) {
        chrome.tabs.sendMessage(tab.id, {
          type: 'TOGGLE_SITE',
          enabled: request.enabled
        }).catch(() => {
          // Ignore errors for tabs that don't have content scripts
        });
      }
    }
    
    sendResponse({ success: true });
  }

  private async handleGetStatus(
    request: GetStatusRequest,
    sendResponse: (response: StatusResponse) => void
  ): Promise<void> {
    const health = this.ltClient.getHealthStatus();
    
    // Get current tab info
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    const host = tab?.url ? new URL(tab.url).hostname : '';
    const siteEnabled = host ? await StorageManager.getSiteEnabled(host) : true;
    
    sendResponse({
      health,
      siteEnabled,
      host
    });
  }

  private async handleHealthPing(sendResponse: (response: any) => void): Promise<void> {
    const health = this.ltClient.getHealthStatus();
    sendResponse({ health });
  }

  private async handleCommand(command: string): Promise<void> {
    // Handle keyboard shortcuts
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab.id) return;

    switch (command) {
      case 'next-suggestion':
        chrome.tabs.sendMessage(tab.id, { type: 'NAVIGATE_NEXT' });
        break;
      case 'previous-suggestion':
        chrome.tabs.sendMessage(tab.id, { type: 'NAVIGATE_PREVIOUS' });
        break;
      case 'apply-suggestion':
        chrome.tabs.sendMessage(tab.id, { type: 'APPLY_FIRST' });
        break;
    }
  }

  // Handle extension lifecycle
  private setupLifecycleHandlers(): void {
    chrome.runtime.onInstalled.addListener((details) => {
      if (details.reason === 'install') {
        // Set default settings on first install
        StorageManager.set(StorageManager.DEFAULT_STORAGE);
      }
    });

    chrome.runtime.onStartup.addListener(() => {
      // Extension started up
      console.log('Grammare Free extension started');
    });
  }

  destroy(): void {
    this.ltClient.destroy();
    
    // Cancel all pending requests
    this.requestQueues.forEach(controller => controller.abort());
    this.requestQueues.clear();
  }
}

// Initialize background service
const backgroundService = new BackgroundService();

// Handle extension shutdown
chrome.runtime.onSuspend.addListener(() => {
  backgroundService.destroy();
});
