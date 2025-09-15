export interface EditorInfo {
  element: HTMLTextAreaElement | HTMLElement;
  id: string;
  type: 'textarea' | 'contenteditable';
  getText(): string;
  setText(text: string): void;
  getSelection(): { start: number; end: number };
  setSelection(start: number, end: number): void;
  addEventListener(type: string, listener: EventListener): void;
  removeEventListener(type: string, listener: EventListener): void;
}

export class EditorDetector {
  private editors = new Map<string, EditorInfo>();
  private observer: MutationObserver | null = null;
  private onEditorAdded: (editor: EditorInfo) => void;
  private onEditorRemoved: (editorId: string) => void;

  constructor(
    onEditorAdded: (editor: EditorInfo) => void,
    onEditorRemoved: (editorId: string) => void
  ) {
    this.onEditorAdded = onEditorAdded;
    this.onEditorRemoved = onEditorRemoved;
  }

  start(): void {
    // Scan existing editors
    this.scanForEditors();
    
    // Watch for new editors
    this.observer = new MutationObserver((mutations) => {
      let shouldScan = false;
      
      for (const mutation of mutations) {
        if (mutation.type === 'childList') {
          for (const node of mutation.addedNodes) {
            if (node.nodeType === Node.ELEMENT_NODE) {
              const element = node as Element;
              if (this.isEditor(element) || element.querySelector('textarea, [contenteditable="true"]')) {
                shouldScan = true;
                break;
              }
            }
          }
        }
      }
      
      if (shouldScan) {
        this.scanForEditors();
      }
    });

    this.observer.observe(document.body, {
      childList: true,
      subtree: true
    });
  }

  stop(): void {
    if (this.observer) {
      this.observer.disconnect();
      this.observer = null;
    }
    
    // Clean up all editors
    for (const editorId of this.editors.keys()) {
      this.onEditorRemoved(editorId);
    }
    this.editors.clear();
  }

  private scanForEditors(): void {
    const currentEditors = new Set<string>();
    
    // Find textareas
    const textareas = document.querySelectorAll('textarea');
    for (const textarea of textareas) {
      if (this.shouldIgnoreElement(textarea)) continue;
      
      const editorId = this.generateEditorId(textarea);
      currentEditors.add(editorId);
      
      if (!this.editors.has(editorId)) {
        const editor = this.createTextareaEditor(textarea, editorId);
        this.editors.set(editorId, editor);
        this.onEditorAdded(editor);
      }
    }
    
    // Find contenteditable elements
    const contenteditables = document.querySelectorAll('[contenteditable="true"]');
    for (const element of contenteditables) {
      if (this.shouldIgnoreElement(element)) continue;
      
      const editorId = this.generateEditorId(element);
      currentEditors.add(editorId);
      
      if (!this.editors.has(editorId)) {
        const editor = this.createContenteditableEditor(element, editorId);
        this.editors.set(editorId, editor);
        this.onEditorAdded(editor);
      }
    }
    
    // Check shadow DOM
    this.scanShadowDOM(document.body, currentEditors);
    
    // Remove editors that no longer exist
    for (const [editorId, editor] of this.editors) {
      if (!currentEditors.has(editorId)) {
        this.editors.delete(editorId);
        this.onEditorRemoved(editorId);
      }
    }
  }

  private scanShadowDOM(root: Element, currentEditors: Set<string>): void {
    const walker = document.createTreeWalker(
      root,
      NodeFilter.SHOW_ELEMENT,
      {
        acceptNode: (node) => {
          if (node.shadowRoot) {
            return NodeFilter.FILTER_ACCEPT;
          }
          return NodeFilter.FILTER_SKIP;
        }
      }
    );

    let node: Element | null;
    while (node = walker.nextNode() as Element) {
      if (node.shadowRoot) {
        // Scan shadow DOM for editors
        const shadowTextareas = node.shadowRoot.querySelectorAll('textarea');
        for (const textarea of shadowTextareas) {
          if (this.shouldIgnoreElement(textarea)) continue;
          
          const editorId = this.generateEditorId(textarea);
          currentEditors.add(editorId);
          
          if (!this.editors.has(editorId)) {
            const editor = this.createTextareaEditor(textarea, editorId);
            this.editors.set(editorId, editor);
            this.onEditorAdded(editor);
          }
        }
        
        const shadowContenteditables = node.shadowRoot.querySelectorAll('[contenteditable="true"]');
        for (const element of shadowContenteditables) {
          if (this.shouldIgnoreElement(element)) continue;
          
          const editorId = this.generateEditorId(element);
          currentEditors.add(editorId);
          
          if (!this.editors.has(editorId)) {
            const editor = this.createContenteditableEditor(element, editorId);
            this.editors.set(editorId, editor);
            this.onEditorAdded(editor);
          }
        }
        
        // Recursively scan nested shadow DOM
        this.scanShadowDOM(node.shadowRoot, currentEditors);
      }
    }
  }

  private isEditor(element: Element): boolean {
    return element.tagName === 'TEXTAREA' || 
           element.getAttribute('contenteditable') === 'true';
  }

  private shouldIgnoreElement(element: Element): boolean {
    // Skip password fields
    if (element.getAttribute('type') === 'password') {
      return true;
    }
    
    // Skip elements with sensitive names
    const name = element.getAttribute('name') || '';
    const id = element.getAttribute('id') || '';
    const className = element.getAttribute('class') || '';
    
    const sensitivePatterns = /password|pass|card|cc|cvv|secret|token|otp/i;
    if (sensitivePatterns.test(name + id + className)) {
      return true;
    }
    
    // Skip if element is hidden
    const style = window.getComputedStyle(element);
    if (style.display === 'none' || style.visibility === 'hidden' || style.opacity === '0') {
      return true;
    }
    
    return false;
  }

  private generateEditorId(element: Element): string {
    // Try to use a stable ID
    if (element.id) {
      return `id:${element.id}`;
    }
    
    // Use a combination of tag, position, and content
    const rect = element.getBoundingClientRect();
    const content = element.textContent?.slice(0, 50) || '';
    return `pos:${element.tagName}:${Math.round(rect.left)}:${Math.round(rect.top)}:${content.length}`;
  }

  private createTextareaEditor(textarea: HTMLTextAreaElement, editorId: string): EditorInfo {
    return {
      element: textarea,
      id: editorId,
      type: 'textarea',
      getText: () => textarea.value,
      setText: (text: string) => {
        textarea.value = text;
        textarea.dispatchEvent(new Event('input', { bubbles: true }));
      },
      getSelection: () => ({
        start: textarea.selectionStart,
        end: textarea.selectionEnd
      }),
      setSelection: (start: number, end: number) => {
        textarea.setSelectionRange(start, end);
      },
      addEventListener: (type: string, listener: EventListener) => {
        textarea.addEventListener(type, listener);
      },
      removeEventListener: (type: string, listener: EventListener) => {
        textarea.removeEventListener(type, listener);
      }
    };
  }

  private createContenteditableEditor(element: HTMLElement, editorId: string): EditorInfo {
    return {
      element,
      id: editorId,
      type: 'contenteditable',
      getText: () => element.textContent || '',
      setText: (text: string) => {
        element.textContent = text;
        element.dispatchEvent(new Event('input', { bubbles: true }));
      },
      getSelection: () => {
        const selection = window.getSelection();
        if (!selection || selection.rangeCount === 0) {
          return { start: 0, end: 0 };
        }
        
        const range = selection.getRangeAt(0);
        const textContent = element.textContent || '';
        
        // Create a temporary range to measure offset
        const tempRange = document.createRange();
        tempRange.setStart(element, 0);
        tempRange.setEnd(range.startContainer, range.startOffset);
        
        const start = tempRange.toString().length;
        tempRange.setEnd(range.endContainer, range.endOffset);
        const end = tempRange.toString().length;
        
        return { start, end };
      },
      setSelection: (start: number, end: number) => {
        const textContent = element.textContent || '';
        if (start < 0 || end < 0 || start > textContent.length || end > textContent.length) {
          return;
        }
        
        const range = document.createRange();
        const walker = document.createTreeWalker(
          element,
          NodeFilter.SHOW_TEXT,
          null
        );
        
        let currentOffset = 0;
        let startNode: Text | null = null;
        let endNode: Text | null = null;
        let startOffset = 0;
        let endOffset = 0;
        
        let node: Text | null;
        while (node = walker.nextNode() as Text) {
          const nodeLength = node.textContent?.length || 0;
          
          if (!startNode && currentOffset + nodeLength >= start) {
            startNode = node;
            startOffset = start - currentOffset;
          }
          
          if (!endNode && currentOffset + nodeLength >= end) {
            endNode = node;
            endOffset = end - currentOffset;
            break;
          }
          
          currentOffset += nodeLength;
        }
        
        if (startNode && endNode) {
          range.setStart(startNode, startOffset);
          range.setEnd(endNode, endOffset);
          
          const selection = window.getSelection();
          selection?.removeAllRanges();
          selection?.addRange(range);
        }
      },
      addEventListener: (type: string, listener: EventListener) => {
        element.addEventListener(type, listener);
      },
      removeEventListener: (type: string, listener: EventListener) => {
        element.removeEventListener(type, listener);
      }
    };
  }

  getEditor(editorId: string): EditorInfo | undefined {
    return this.editors.get(editorId);
  }

  getAllEditors(): EditorInfo[] {
    return Array.from(this.editors.values());
  }
}
