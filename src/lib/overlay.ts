import type { LanguageToolMatch } from '../../types/languagetool.js';
import type { ClientRect } from './mirrors.js';
import { TextMirror } from './mirrors.js';

export interface Suggestion {
  text: string;
  match: LanguageToolMatch;
}

export class GrammarOverlay {
  private container: HTMLDivElement;
  private underlines = new Map<string, HTMLDivElement>();
  private tooltip: HTMLDivElement | null = null;
  private activeMatch: LanguageToolMatch | null = null;
  private mirror: TextMirror;
  private editorElement: HTMLElement;
  private onReplace: (match: LanguageToolMatch, replacement: string) => void;
  private onIgnore: (match: LanguageToolMatch) => void;
  private onDisableRule: (ruleId: string) => void;

  constructor(
    editorElement: HTMLElement,
    onReplace: (match: LanguageToolMatch, replacement: string) => void,
    onIgnore: (match: LanguageToolMatch) => void,
    onDisableRule: (ruleId: string) => void
  ) {
    this.editorElement = editorElement;
    this.onReplace = onReplace;
    this.onIgnore = onIgnore;
    this.onDisableRule = onDisableRule;
    this.mirror = new TextMirror(editorElement);
    
    this.container = this.createContainer();
    this.tooltip = this.createTooltip();
    
    this.setupEventListeners();
  }

  private createContainer(): HTMLDivElement {
    const container = document.createElement('div');
    container.className = 'grammare-overlay';
    container.style.cssText = `
      position: absolute;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      pointer-events: none;
      z-index: 1000;
      overflow: hidden;
    `;
    
    // Insert after the editor element
    this.editorElement.parentNode?.insertBefore(container, this.editorElement.nextSibling);
    
    return container;
  }

  private createTooltip(): HTMLDivElement {
    const tooltip = document.createElement('div');
    tooltip.className = 'grammare-tooltip';
    tooltip.style.cssText = `
      position: absolute;
      background: #2d3748;
      color: white;
      padding: 12px;
      border-radius: 6px;
      font-size: 14px;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
      z-index: 1001;
      max-width: 300px;
      pointer-events: auto;
      display: none;
    `;
    
    document.body.appendChild(tooltip);
    return tooltip;
  }

  private setupEventListeners(): void {
    // Handle clicks on underlines
    this.container.addEventListener('click', (e) => {
      const target = e.target as HTMLElement;
      if (target.classList.contains('grammare-underline')) {
        const matchId = target.dataset.matchId;
        if (matchId) {
          this.showTooltip(matchId);
        }
      }
    });

    // Handle keyboard navigation
    document.addEventListener('keydown', (e) => {
      if (e.altKey) {
        switch (e.key) {
          case '.':
            e.preventDefault();
            this.navigateToNextSuggestion();
            break;
          case ',':
            e.preventDefault();
            this.navigateToPreviousSuggestion();
            break;
          case '/':
            e.preventDefault();
            this.applyFirstSuggestion();
            break;
        }
      }
      
      if (e.key === 'Escape') {
        this.hideTooltip();
      }
    });

    // Hide tooltip when clicking outside
    document.addEventListener('click', (e) => {
      if (this.tooltip && !this.tooltip.contains(e.target as Node)) {
        this.hideTooltip();
      }
    });
  }

  updateMatches(matches: LanguageToolMatch[], text: string): void {
    this.clearUnderlines();
    this.mirror.updateText(text);
    
    for (const match of matches) {
      this.createUnderline(match, text);
    }
  }

  private createUnderline(match: LanguageToolMatch, text: string): void {
    const rects = this.mirror.getClientRectsForRange(match.offset, match.length);
    if (rects.length === 0) return;

    const matchId = `${match.offset}-${match.length}-${match.rule.id}`;
    
    for (const rect of rects) {
      const underline = document.createElement('div');
      underline.className = 'grammare-underline';
      underline.dataset.matchId = matchId;
      underline.style.cssText = `
        position: absolute;
        left: ${rect.left}px;
        top: ${rect.top + rect.height - 2}px;
        width: ${rect.width}px;
        height: 2px;
        background: #e53e3e;
        pointer-events: auto;
        cursor: pointer;
        border-radius: 1px;
      `;
      
      this.container.appendChild(underline);
      this.underlines.set(matchId, underline);
    }
  }

  private showTooltip(matchId: string): void {
    if (!this.tooltip) return;
    
    const underline = this.underlines.get(matchId);
    if (!underline) return;

    // Find the match data
    const match = this.findMatchById(matchId);
    if (!match) return;

    this.activeMatch = match;
    
    // Build tooltip content
    this.tooltip.innerHTML = this.buildTooltipContent(match);
    this.tooltip.style.display = 'block';
    
    // Position tooltip
    this.positionTooltip(underline);
    
    // Focus first button for keyboard navigation
    const firstButton = this.tooltip.querySelector('button') as HTMLButtonElement;
    if (firstButton) {
      firstButton.focus();
    }
    
    // Add event listeners for tooltip buttons
    this.setupTooltipEventListeners();
  }

  private buildTooltipContent(match: LanguageToolMatch): string {
    const replacements = match.replacements.slice(0, 5);
    const ruleDescription = match.rule.description || match.message;
    
    let html = `
      <div class="grammare-tooltip-header">
        <div class="grammare-tooltip-message">${this.escapeHtml(ruleDescription)}</div>
        <button class="grammare-tooltip-close" aria-label="Close">×</button>
      </div>
    `;
    
    if (replacements.length > 0) {
      html += '<div class="grammare-tooltip-suggestions">';
      html += '<div class="grammare-tooltip-label">Suggestions:</div>';
      
      for (const replacement of replacements) {
        html += `
          <button class="grammare-tooltip-suggestion" data-replacement="${this.escapeHtml(replacement.value)}">
            ${this.escapeHtml(replacement.value)}
          </button>
        `;
      }
      
      html += '</div>';
    }
    
    html += `
      <div class="grammare-tooltip-actions">
        <button class="grammare-tooltip-ignore" data-action="ignore">Ignore once</button>
        <button class="grammare-tooltip-disable" data-action="disable">Disable rule…</button>
      </div>
    `;
    
    return html;
  }

  private positionTooltip(underline: HTMLElement): void {
    if (!this.tooltip) return;
    
    const rect = underline.getBoundingClientRect();
    const tooltipRect = this.tooltip.getBoundingClientRect();
    const viewport = {
      width: window.innerWidth,
      height: window.innerHeight
    };
    
    let left = rect.left;
    let top = rect.top - tooltipRect.height - 8;
    
    // Adjust if tooltip would go off-screen
    if (left + tooltipRect.width > viewport.width) {
      left = viewport.width - tooltipRect.width - 16;
    }
    
    if (top < 0) {
      top = rect.bottom + 8;
    }
    
    this.tooltip.style.left = `${left}px`;
    this.tooltip.style.top = `${top}px`;
  }

  private setupTooltipEventListeners(): void {
    if (!this.tooltip || !this.activeMatch) return;
    
    // Handle suggestion button clicks
    const suggestionButtons = this.tooltip.querySelectorAll('.grammare-tooltip-suggestion');
    suggestionButtons.forEach((button) => {
      button.addEventListener('click', () => {
        const replacement = button.getAttribute('data-replacement');
        if (replacement && this.activeMatch) {
          this.onReplace(this.activeMatch, replacement);
          this.hideTooltip();
        }
      });
    });
    
    // Handle action button clicks
    const ignoreButton = this.tooltip.querySelector('.grammare-tooltip-ignore');
    const disableButton = this.tooltip.querySelector('.grammare-tooltip-disable');
    
    if (ignoreButton) {
      ignoreButton.addEventListener('click', () => {
        if (this.activeMatch) {
          this.onIgnore(this.activeMatch);
          this.hideTooltip();
        }
      });
    }
    
    if (disableButton) {
      disableButton.addEventListener('click', () => {
        if (this.activeMatch) {
          this.onDisableRule(this.activeMatch.rule.id);
          this.hideTooltip();
        }
      });
    }
    
    // Handle close button
    const closeButton = this.tooltip.querySelector('.grammare-tooltip-close');
    if (closeButton) {
      closeButton.addEventListener('click', () => {
        this.hideTooltip();
      });
    }
  }

  private hideTooltip(): void {
    if (this.tooltip) {
      this.tooltip.style.display = 'none';
    }
    this.activeMatch = null;
  }

  private findMatchById(matchId: string): LanguageToolMatch | null {
    // Find match from the stored matches array
    for (const match of this.matches) {
      const id = `${match.offset}-${match.length}-${match.rule.id}`;
      if (id === matchId) {
        return match;
      }
    }
    return null;
  }

  private escapeHtml(text: string): string {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  private clearUnderlines(): void {
    this.underlines.forEach(underline => {
      underline.remove();
    });
    this.underlines.clear();
  }

  private navigateToNextSuggestion(): void {
    // Implementation for keyboard navigation
    const underlines = Array.from(this.underlines.values());
    if (underlines.length === 0) return;
    
    // Find current active underline and move to next
    // This is a simplified implementation
    const firstUnderline = underlines[0];
    if (firstUnderline) {
      this.showTooltip(firstUnderline.dataset.matchId || '');
    }
  }

  private navigateToPreviousSuggestion(): void {
    // Implementation for keyboard navigation
    const underlines = Array.from(this.underlines.values());
    if (underlines.length === 0) return;
    
    // Find current active underline and move to previous
    // This is a simplified implementation
    const lastUnderline = underlines[underlines.length - 1];
    if (lastUnderline) {
      this.showTooltip(lastUnderline.dataset.matchId || '');
    }
  }

  private applyFirstSuggestion(): void {
    if (!this.activeMatch || this.activeMatch.replacements.length === 0) return;
    
    const firstReplacement = this.activeMatch.replacements[0].value;
    this.onReplace(this.activeMatch, firstReplacement);
    this.hideTooltip();
  }

  // Public methods for external control
  setMatches(matches: LanguageToolMatch[]): void {
    this.matches = matches;
  }

  private matches: LanguageToolMatch[] = [];

  destroy(): void {
    this.clearUnderlines();
    this.hideTooltip();
    
    if (this.container.parentNode) {
      this.container.parentNode.removeChild(this.container);
    }
    
    if (this.tooltip && this.tooltip.parentNode) {
      this.tooltip.parentNode.removeChild(this.tooltip);
    }
    
    this.mirror.destroy();
  }
}
