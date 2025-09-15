import type { LanguageToolMatch } from '../types/languagetool.js';
import { EditorDetector, type EditorInfo } from './lib/editors.js';
import { GrammarOverlay } from './lib/overlay.js';
import { debounceWithCancel } from './lib/debounce.js';
import { StorageManager } from './lib/storage.js';
import { AccessibilityManager } from './lib/a11y.js';

interface CheckRequest {
  editorId: string;
  text: string;
  requestId: string;
}

interface CheckResponse {
  requestId: string;
  matches: LanguageToolMatch[];
  error?: string;
}

class GrammarChecker {
  private detector: EditorDetector;
  private overlays = new Map<string, GrammarOverlay>();
  private debouncedChecks = new Map<string, { debounced: () => void; cancel: () => void }>();
  private isEnabled = true;
  private currentRequestId = 0;

  constructor() {
    this.detector = new EditorDetector(
      (editor) => this.onEditorAdded(editor),
      (editorId) => this.onEditorRemoved(editorId)
    );
    
    this.setupMessageListener();
    this.setupKeyboardShortcuts();
    this.initialize();
  }

  private async initialize(): Promise<void> {
    // Check if extension is enabled for this site
    const host = window.location.hostname;
    const isDomainAllowed = await StorageManager.isDomainAllowed(host);
    const isSiteEnabled = await StorageManager.getSiteEnabled(host);
    
    this.isEnabled = isDomainAllowed && isSiteEnabled;
    
    if (this.isEnabled) {
      this.detector.start();
    }
  }

  private setupMessageListener(): void {
    chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
      switch (message.type) {
        case 'CHECK_TEXT':
          this.handleCheckRequest(message as CheckRequest);
          break;
        case 'CLEAR_OVERLAYS':
          this.clearAllOverlays();
          break;
        case 'TOGGLE_SITE':
          this.toggleSite(message.enabled);
          break;
        case 'UPDATE_SETTINGS':
          this.initialize(); // Re-initialize with new settings
          break;
      }
    });
  }

  private setupKeyboardShortcuts(): void {
    AccessibilityManager.setupKeyboardShortcuts();
  }

  private onEditorAdded(editor: EditorInfo): void {
    if (!this.isEnabled) return;
    
    // Create overlay for this editor
    const overlay = new GrammarOverlay(
      editor.element,
      (match, replacement) => this.replaceText(editor, match, replacement),
      (match) => this.ignoreMatch(editor, match),
      (ruleId) => this.disableRule(ruleId)
    );
    
    this.overlays.set(editor.id, overlay);
    
    // Set up debounced checking
    const { debounced, cancel } = debounceWithCancel(
      () => this.checkEditor(editor),
      500
    );
    
    this.debouncedChecks.set(editor.id, { debounced, cancel });
    
    // Listen for input events
    editor.addEventListener('input', debounced);
    editor.addEventListener('blur', debounced);
  }

  private onEditorRemoved(editorId: string): void {
    // Clean up overlay
    const overlay = this.overlays.get(editorId);
    if (overlay) {
      overlay.destroy();
      this.overlays.delete(editorId);
    }
    
    // Clean up debounced check
    const debouncedCheck = this.debouncedChecks.get(editorId);
    if (debouncedCheck) {
      debouncedCheck.cancel();
      this.debouncedChecks.delete(editorId);
    }
  }

  private async checkEditor(editor: EditorInfo): Promise<void> {
    if (!this.isEnabled) return;
    
    const text = editor.getText();
    if (!text.trim()) {
      this.clearOverlay(editor.id);
      return;
    }
    
    if (text.length > 20000) {
      this.showTextTooLongBadge(editor.id);
      return;
    }
    
    const requestId = (++this.currentRequestId).toString();
    
    try {
      // Send check request to background script
      const response = await chrome.runtime.sendMessage({
        type: 'LT_CHECK',
        editorId: editor.id,
        text,
        requestId
      }) as CheckResponse;
      
      if (response.requestId === requestId) {
        this.updateOverlay(editor.id, response.matches, text);
      }
    } catch (error) {
      console.warn('Grammar check failed:', error);
      this.showErrorBadge(editor.id);
    }
  }

  private updateOverlay(editorId: string, matches: LanguageToolMatch[], text: string): void {
    const overlay = this.overlays.get(editorId);
    if (overlay) {
      overlay.setMatches(matches);
      overlay.updateMatches(matches, text);
    }
  }

  private clearOverlay(editorId: string): void {
    const overlay = this.overlays.get(editorId);
    if (overlay) {
      overlay.updateMatches([], '');
    }
  }

  private clearAllOverlays(): void {
    this.overlays.forEach(overlay => {
      overlay.updateMatches([], '');
    });
  }

  private showTextTooLongBadge(editorId: string): void {
    // Show a badge indicating text is too long
    const overlay = this.overlays.get(editorId);
    if (overlay) {
      // This would need to be implemented in the overlay
      console.warn('Text too long for grammar checking');
    }
  }

  private showErrorBadge(editorId: string): void {
    // Show a badge indicating an error occurred
    const overlay = this.overlays.get(editorId);
    if (overlay) {
      // This would need to be implemented in the overlay
      console.warn('Grammar check error');
    }
  }

  private replaceText(editor: EditorInfo, match: LanguageToolMatch, replacement: string): void {
    const text = editor.getText();
    const newText = text.slice(0, match.offset) + replacement + text.slice(match.offset + match.length);
    
    // Preserve selection
    const selection = editor.getSelection();
    const lengthDiff = replacement.length - match.length;
    
    editor.setText(newText);
    
    // Adjust selection
    const newStart = Math.max(0, selection.start + (selection.start > match.offset ? lengthDiff : 0));
    const newEnd = Math.max(0, selection.end + (selection.end > match.offset ? lengthDiff : 0));
    
    editor.setSelection(newStart, newEnd);
    
    // Trigger input event
    editor.element.dispatchEvent(new Event('input', { bubbles: true }));
    
    // Re-check after replacement
    setTimeout(() => {
      const debouncedCheck = this.debouncedChecks.get(editor.id);
      if (debouncedCheck) {
        debouncedCheck.debounced();
      }
    }, 100);
  }

  private ignoreMatch(editor: EditorInfo, match: LanguageToolMatch): void {
    // For now, just hide the overlay for this match
    // In a full implementation, this would be stored per-site
    console.log('Ignoring match:', match);
  }

  private async disableRule(ruleId: string): Promise<void> {
    await StorageManager.addDisabledRule(ruleId);
    AccessibilityManager.announceToScreenReader(`Rule ${ruleId} disabled`);
    
    // Re-check all editors with new rule settings
    this.overlays.forEach((overlay, editorId) => {
      const debouncedCheck = this.debouncedChecks.get(editorId);
      if (debouncedCheck) {
        debouncedCheck.debounced();
      }
    });
  }

  private handleCheckRequest(request: CheckRequest): void {
    // This would be called by the background script
    // For now, we handle checking directly in checkEditor
  }

  private toggleSite(enabled: boolean): void {
    this.isEnabled = enabled;
    
    if (enabled) {
      this.detector.start();
    } else {
      this.detector.stop();
      this.clearAllOverlays();
    }
  }

  destroy(): void {
    this.detector.stop();
    this.overlays.forEach(overlay => overlay.destroy());
    this.overlays.clear();
    this.debouncedChecks.forEach(({ cancel }) => cancel());
    this.debouncedChecks.clear();
  }
}

// Initialize the grammar checker
let grammarChecker: GrammarChecker | null = null;

// Wait for DOM to be ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    grammarChecker = new GrammarChecker();
  });
} else {
  grammarChecker = new GrammarChecker();
}

// Clean up on page unload
window.addEventListener('beforeunload', () => {
  if (grammarChecker) {
    grammarChecker.destroy();
  }
});
