import { StorageManager, type StorageData } from './lib/storage.js';

class OptionsController {
  private loadingElement: HTMLElement;
  private contentElement: HTMLElement;
  private alertsContainer: HTMLElement;
  
  // Form elements
  private ltUrlInput: HTMLInputElement;
  private languageSelect: HTMLSelectElement;
  private authHeaderNameInput: HTMLInputElement;
  private authHeaderValueInput: HTMLInputElement;
  private respectProxyCheckbox: HTMLInputElement;
  private allowlistTextarea: HTMLTextAreaElement;
  private blocklistTextarea: HTMLTextAreaElement;
  private workModeCheckbox: HTMLInputElement;
  
  // Buttons
  private testConnectionBtn: HTMLButtonElement;
  private saveSettingsBtn: HTMLButtonElement;
  private exportSettingsBtn: HTMLButtonElement;
  private copySettingsBtn: HTMLButtonElement;
  private importSettingsInput: HTMLInputElement;
  
  // Status elements
  private connectionStatusElement: HTMLElement;
  private lastCheckElement: HTMLElement;

  constructor() {
    this.loadingElement = document.getElementById('loading')!;
    this.contentElement = document.getElementById('content')!;
    this.alertsContainer = document.getElementById('alerts')!;
    
    // Form elements
    this.ltUrlInput = document.getElementById('lt-url') as HTMLInputElement;
    this.languageSelect = document.getElementById('lt-language') as HTMLSelectElement;
    this.authHeaderNameInput = document.getElementById('auth-header-name') as HTMLInputElement;
    this.authHeaderValueInput = document.getElementById('auth-header-value') as HTMLInputElement;
    this.respectProxyCheckbox = document.getElementById('respect-proxy') as HTMLInputElement;
    this.allowlistTextarea = document.getElementById('allowlist') as HTMLTextAreaElement;
    this.blocklistTextarea = document.getElementById('blocklist') as HTMLTextAreaElement;
    this.workModeCheckbox = document.getElementById('work-mode') as HTMLInputElement;
    
    // Buttons
    this.testConnectionBtn = document.getElementById('test-connection') as HTMLButtonElement;
    this.saveSettingsBtn = document.getElementById('save-settings') as HTMLButtonElement;
    this.exportSettingsBtn = document.getElementById('export-settings') as HTMLButtonElement;
    this.copySettingsBtn = document.getElementById('copy-settings') as HTMLButtonElement;
    this.importSettingsInput = document.getElementById('import-settings') as HTMLInputElement;
    
    // Status elements
    this.connectionStatusElement = document.getElementById('connection-status')!;
    this.lastCheckElement = document.getElementById('last-check')!;

    this.setupEventListeners();
    this.initialize();
  }

  private setupEventListeners(): void {
    this.testConnectionBtn.addEventListener('click', () => this.testConnection());
    this.saveSettingsBtn.addEventListener('click', () => this.saveSettings());
    this.exportSettingsBtn.addEventListener('click', () => this.exportSettings());
    this.copySettingsBtn.addEventListener('click', () => this.copySettings());
    this.importSettingsInput.addEventListener('change', (e) => this.importSettings(e));
    
    // Auto-save on input change
    [this.ltUrlInput, this.languageSelect, this.authHeaderNameInput, 
     this.authHeaderValueInput, this.respectProxyCheckbox, this.allowlistTextarea,
     this.blocklistTextarea, this.workModeCheckbox].forEach(element => {
      element.addEventListener('change', () => this.saveSettings());
    });
  }

  private async initialize(): Promise<void> {
    try {
      await this.loadSettings();
      await this.updateStatus();
      this.showContent();
    } catch (error) {
      this.showAlert('Failed to load settings: ' + (error as Error).message, 'error');
    }
  }

  private async loadSettings(): Promise<void> {
    const settings = await StorageManager.get();
    
    this.ltUrlInput.value = settings.ltUrl;
    this.languageSelect.value = settings.language;
    this.authHeaderNameInput.value = settings.auth.headerName || '';
    this.authHeaderValueInput.value = settings.auth.headerValue || '';
    this.respectProxyCheckbox.checked = settings.respectProxy;
    this.allowlistTextarea.value = settings.allowlist.join('\n');
    this.blocklistTextarea.value = settings.blocklist.join('\n');
    this.workModeCheckbox.checked = settings.workMode;
  }

  private async saveSettings(): Promise<void> {
    try {
      const settings: Partial<StorageData> = {
        ltUrl: this.ltUrlInput.value,
        language: this.languageSelect.value as 'en-GB' | 'en-US' | 'auto',
        auth: {
          headerName: this.authHeaderNameInput.value || undefined,
          headerValue: this.authHeaderValueInput.value || undefined
        },
        respectProxy: this.respectProxyCheckbox.checked,
        allowlist: this.allowlistTextarea.value.split('\n').filter(line => line.trim()),
        blocklist: this.blocklistTextarea.value.split('\n').filter(line => line.trim()),
        workMode: this.workModeCheckbox.checked
      };

      await StorageManager.set(settings);
      this.showAlert('Settings saved successfully', 'success');
      
      // Update status after saving
      setTimeout(() => this.updateStatus(), 1000);
    } catch (error) {
      this.showAlert('Failed to save settings: ' + (error as Error).message, 'error');
    }
  }

  private async testConnection(): Promise<void> {
    this.testConnectionBtn.disabled = true;
    this.testConnectionBtn.textContent = 'Testing...';
    
    try {
      const response = await chrome.runtime.sendMessage({ type: 'HEALTH_PING' });
      const health = response.health;
      
      this.updateConnectionStatus(health);
      
      if (health.status === 'healthy') {
        this.showAlert('Connection successful!', 'success');
      } else if (health.status === 'degraded') {
        this.showAlert('Connection degraded. Server may be slow.', 'warning');
      } else {
        this.showAlert('Connection failed. Check your server URL and network.', 'error');
      }
    } catch (error) {
      this.showAlert('Connection test failed: ' + (error as Error).message, 'error');
      this.updateConnectionStatus({ status: 'offline', lastCheck: 0, retryCount: 0 });
    } finally {
      this.testConnectionBtn.disabled = false;
      this.testConnectionBtn.textContent = 'Test Connection';
    }
  }

  private async updateStatus(): Promise<void> {
    try {
      const response = await chrome.runtime.sendMessage({ type: 'HEALTH_PING' });
      this.updateConnectionStatus(response.health);
    } catch (error) {
      console.warn('Failed to update status:', error);
    }
  }

  private updateConnectionStatus(health: any): void {
    const statusClass = health.status;
    const statusText = health.status.charAt(0).toUpperCase() + health.status.slice(1);
    
    this.connectionStatusElement.className = `status-indicator ${statusClass}`;
    this.connectionStatusElement.innerHTML = `
      <div class="status-dot ${statusClass}"></div>
      <span>${statusText}</span>
    `;
    
    if (health.lastCheck > 0) {
      const lastCheck = new Date(health.lastCheck);
      this.lastCheckElement.textContent = lastCheck.toLocaleString();
    } else {
      this.lastCheckElement.textContent = 'Never';
    }
  }

  private async exportSettings(): Promise<void> {
    try {
      const settings = await StorageManager.exportSettings();
      const blob = new Blob([settings], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      
      const a = document.createElement('a');
      a.href = url;
      a.download = 'grammare-free-settings.json';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      
      URL.revokeObjectURL(url);
      this.showAlert('Settings exported successfully', 'success');
    } catch (error) {
      this.showAlert('Failed to export settings: ' + (error as Error).message, 'error');
    }
  }

  private async copySettings(): Promise<void> {
    try {
      const settings = await StorageManager.exportSettings();
      await navigator.clipboard.writeText(settings);
      this.showAlert('Settings copied to clipboard', 'success');
    } catch (error) {
      this.showAlert('Failed to copy settings: ' + (error as Error).message, 'error');
    }
  }

  private async importSettings(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    
    if (!file) return;
    
    try {
      const text = await file.text();
      await StorageManager.importSettings(text);
      await this.loadSettings();
      this.showAlert('Settings imported successfully', 'success');
    } catch (error) {
      this.showAlert('Failed to import settings: ' + (error as Error).message, 'error');
    } finally {
      input.value = '';
    }
  }

  private showContent(): void {
    this.loadingElement.classList.add('hidden');
    this.contentElement.classList.remove('hidden');
  }

  private showAlert(message: string, type: 'info' | 'warning' | 'error' | 'success'): void {
    const alert = document.createElement('div');
    alert.className = `alert ${type}`;
    alert.textContent = message;
    
    this.alertsContainer.appendChild(alert);
    
    // Remove after 5 seconds
    setTimeout(() => {
      if (alert.parentNode) {
        alert.parentNode.removeChild(alert);
      }
    }, 5000);
  }
}

// Initialize options page when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
  new OptionsController();
});
