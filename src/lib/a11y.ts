export class AccessibilityManager {
  private focusTrap: HTMLElement[] = [];
  private currentFocusIndex = -1;

  setupFocusTrap(container: HTMLElement): void {
    const focusableElements = this.getFocusableElements(container);
    this.focusTrap = focusableElements;
    this.currentFocusIndex = 0;
    
    if (focusableElements.length > 0) {
      focusableElements[0].focus();
    }
  }

  private getFocusableElements(container: HTMLElement): HTMLElement[] {
    const focusableSelectors = [
      'button:not([disabled])',
      'input:not([disabled])',
      'select:not([disabled])',
      'textarea:not([disabled])',
      'a[href]',
      '[tabindex]:not([tabindex="-1"])'
    ];
    
    const elements: HTMLElement[] = [];
    focusableSelectors.forEach(selector => {
      const found = container.querySelectorAll(selector);
      found.forEach(element => {
        if (this.isElementVisible(element as HTMLElement)) {
          elements.push(element as HTMLElement);
        }
      });
    });
    
    return elements;
  }

  private isElementVisible(element: HTMLElement): boolean {
    const style = window.getComputedStyle(element);
    return style.display !== 'none' && 
           style.visibility !== 'hidden' && 
           style.opacity !== '0';
  }

  handleKeyNavigation(event: KeyboardEvent): boolean {
    if (this.focusTrap.length === 0) return false;
    
    switch (event.key) {
      case 'Tab':
        event.preventDefault();
        this.navigateFocus(event.shiftKey ? -1 : 1);
        return true;
        
      case 'ArrowDown':
      case 'ArrowRight':
        event.preventDefault();
        this.navigateFocus(1);
        return true;
        
      case 'ArrowUp':
      case 'ArrowLeft':
        event.preventDefault();
        this.navigateFocus(-1);
        return true;
        
      case 'Home':
        event.preventDefault();
        this.currentFocusIndex = 0;
        this.focusTrap[0]?.focus();
        return true;
        
      case 'End':
        event.preventDefault();
        this.currentFocusIndex = this.focusTrap.length - 1;
        this.focusTrap[this.currentFocusIndex]?.focus();
        return true;
    }
    
    return false;
  }

  private navigateFocus(direction: number): void {
    if (this.focusTrap.length === 0) return;
    
    this.currentFocusIndex += direction;
    
    if (this.currentFocusIndex < 0) {
      this.currentFocusIndex = this.focusTrap.length - 1;
    } else if (this.currentFocusIndex >= this.focusTrap.length) {
      this.currentFocusIndex = 0;
    }
    
    this.focusTrap[this.currentFocusIndex]?.focus();
  }

  clearFocusTrap(): void {
    this.focusTrap = [];
    this.currentFocusIndex = -1;
  }

  // ARIA utilities
  static setAriaExpanded(element: HTMLElement, expanded: boolean): void {
    element.setAttribute('aria-expanded', expanded.toString());
  }

  static setAriaSelected(element: HTMLElement, selected: boolean): void {
    element.setAttribute('aria-selected', selected.toString());
  }

  static setAriaActiveDescendant(container: HTMLElement, descendantId: string): void {
    container.setAttribute('aria-activedescendant', descendantId);
  }

  static announceToScreenReader(message: string): void {
    const announcement = document.createElement('div');
    announcement.setAttribute('aria-live', 'polite');
    announcement.setAttribute('aria-atomic', 'true');
    announcement.style.cssText = `
      position: absolute;
      left: -10000px;
      width: 1px;
      height: 1px;
      overflow: hidden;
    `;
    announcement.textContent = message;
    
    document.body.appendChild(announcement);
    
    // Remove after announcement
    setTimeout(() => {
      if (announcement.parentNode) {
        announcement.parentNode.removeChild(announcement);
      }
    }, 1000);
  }

  // Tooltip accessibility
  static setupTooltipAccessibility(tooltip: HTMLElement): void {
    tooltip.setAttribute('role', 'tooltip');
    tooltip.setAttribute('aria-live', 'polite');
    
    // Add close button functionality
    const closeButton = tooltip.querySelector('.grammare-tooltip-close');
    if (closeButton) {
      closeButton.addEventListener('click', () => {
        tooltip.style.display = 'none';
        tooltip.setAttribute('aria-hidden', 'true');
      });
    }
    
    // Handle suggestion button clicks
    const suggestionButtons = tooltip.querySelectorAll('.grammare-tooltip-suggestion');
    suggestionButtons.forEach((button, index) => {
      button.setAttribute('aria-describedby', 'grammare-suggestion-description');
      button.addEventListener('click', () => {
        AccessibilityManager.announceToScreenReader(`Applied suggestion: ${button.textContent}`);
      });
    });
    
    // Handle action button clicks
    const actionButtons = tooltip.querySelectorAll('.grammare-tooltip-ignore, .grammare-tooltip-disable');
    actionButtons.forEach(button => {
      button.addEventListener('click', () => {
        const action = button.classList.contains('grammare-tooltip-ignore') ? 'ignored' : 'disabled';
        AccessibilityManager.announceToScreenReader(`Rule ${action}`);
      });
    });
  }

  // Keyboard shortcuts
  static setupKeyboardShortcuts(): void {
    document.addEventListener('keydown', (event) => {
      // Alt + . for next suggestion
      if (event.altKey && event.key === '.') {
        event.preventDefault();
        // This will be handled by the overlay
      }
      
      // Alt + , for previous suggestion
      if (event.altKey && event.key === ',') {
        event.preventDefault();
        // This will be handled by the overlay
      }
      
      // Alt + / for apply first suggestion
      if (event.altKey && event.key === '/') {
        event.preventDefault();
        // This will be handled by the overlay
      }
    });
  }
}
