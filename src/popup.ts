interface StatusResponse {
  health: {
    status: 'healthy' | 'degraded' | 'offline';
    lastCheck: number;
    retryCount: number;
    error?: string;
  };
  siteEnabled: boolean;
  host: string;
}

class PopupController {
  private loadingElement: HTMLElement;
  private contentElement: HTMLElement;
  private errorElement: HTMLElement;
  private statusIndicator: HTMLElement;
  private statusText: HTMLElement;
  private currentSiteElement: HTMLElement;
  private siteToggle: HTMLElement;
  private optionsBtn: HTMLButtonElement;
  private refreshBtn: HTMLButtonElement;
  private currentHost: string = '';
  private currentSiteEnabled: boolean = true;

  constructor() {
    this.loadingElement = document.getElementById('loading')!;
    this.contentElement = document.getElementById('content')!;
    this.errorElement = document.getElementById('error')!;
    this.statusIndicator = document.getElementById('status-indicator')!;
    this.statusText = document.getElementById('status-text')!;
    this.currentSiteElement = document.getElementById('current-site')!;
    this.siteToggle = document.getElementById('site-toggle')!;
    this.optionsBtn = document.getElementById('options-btn') as HTMLButtonElement;
    this.refreshBtn = document.getElementById('refresh-btn') as HTMLButtonElement;

    this.setupEventListeners();
    this.initialize();
  }

  private setupEventListeners(): void {
    this.siteToggle.addEventListener('click', () => {
      this.toggleSite();
    });

    this.optionsBtn.addEventListener('click', () => {
      chrome.runtime.openOptionsPage();
    });

    this.refreshBtn.addEventListener('click', () => {
      this.refreshStatus();
    });
  }

  private async initialize(): Promise<void> {
    try {
      await this.loadStatus();
      this.showContent();
    } catch (error) {
      this.showError('Failed to load status: ' + (error as Error).message);
    }
  }

  private async loadStatus(): Promise<void> {
    const response = await chrome.runtime.sendMessage({ type: 'GET_STATUS' }) as StatusResponse;
    
    this.currentHost = response.host;
    this.currentSiteEnabled = response.siteEnabled;
    
    this.updateStatusDisplay(response.health);
    this.updateSiteDisplay();
    this.updateToggleState();
  }

  private updateStatusDisplay(health: StatusResponse['health']): void {
    // Update status indicator
    this.statusIndicator.className = `status-indicator ${health.status}`;
    
    // Update status text
    let statusText = '';
    switch (health.status) {
      case 'healthy':
        statusText = 'Healthy';
        break;
      case 'degraded':
        statusText = 'Degraded';
        break;
      case 'offline':
        statusText = 'Offline';
        break;
    }
    
    if (health.error) {
      statusText += ` (${health.error})`;
    }
    
    this.statusText.textContent = statusText;
  }

  private updateSiteDisplay(): void {
    this.currentSiteElement.textContent = this.currentHost;
  }

  private updateToggleState(): void {
    if (this.currentSiteEnabled) {
      this.siteToggle.classList.add('active');
    } else {
      this.siteToggle.classList.remove('active');
    }
  }

  private async toggleSite(): Promise<void> {
    const newState = !this.currentSiteEnabled;
    
    try {
      await chrome.runtime.sendMessage({
        type: 'TOGGLE_SITE',
        host: this.currentHost,
        enabled: newState
      });
      
      this.currentSiteEnabled = newState;
      this.updateToggleState();
      
      // Show feedback
      this.showTemporaryMessage(
        newState ? 'Enabled on this site' : 'Disabled on this site'
      );
    } catch (error) {
      this.showError('Failed to toggle site: ' + (error as Error).message);
    }
  }

  private async refreshStatus(): Promise<void> {
    this.showLoading();
    
    try {
      await this.loadStatus();
      this.showContent();
    } catch (error) {
      this.showError('Failed to refresh: ' + (error as Error).message);
    }
  }

  private showLoading(): void {
    this.loadingElement.style.display = 'flex';
    this.contentElement.style.display = 'none';
    this.errorElement.style.display = 'none';
  }

  private showContent(): void {
    this.loadingElement.style.display = 'none';
    this.contentElement.style.display = 'block';
    this.errorElement.style.display = 'none';
  }

  private showError(message: string): void {
    this.loadingElement.style.display = 'none';
    this.contentElement.style.display = 'none';
    this.errorElement.style.display = 'block';
    this.errorElement.textContent = message;
  }

  private showTemporaryMessage(message: string): void {
    // Create a temporary message element
    const messageEl = document.createElement('div');
    messageEl.style.cssText = `
      position: fixed;
      top: 10px;
      left: 10px;
      right: 10px;
      background: #4299e1;
      color: white;
      padding: 8px 12px;
      border-radius: 6px;
      font-size: 12px;
      text-align: center;
      z-index: 1000;
    `;
    messageEl.textContent = message;
    
    document.body.appendChild(messageEl);
    
    // Remove after 2 seconds
    setTimeout(() => {
      if (messageEl.parentNode) {
        messageEl.parentNode.removeChild(messageEl);
      }
    }, 2000);
  }
}

// Initialize popup when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
  new PopupController();
});
