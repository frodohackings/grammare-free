export interface TextPosition {
  offset: number;
  length: number;
}

export interface ClientRect {
  left: number;
  top: number;
  right: number;
  bottom: number;
  width: number;
  height: number;
}

export class TextMirror {
  private mirror: HTMLDivElement;
  private originalElement: HTMLElement;
  private isTextarea: boolean;

  constructor(originalElement: HTMLElement) {
    this.originalElement = originalElement;
    this.isTextarea = originalElement.tagName === 'TEXTAREA';
    this.mirror = this.createMirror();
  }

  private createMirror(): HTMLDivElement {
    const mirror = document.createElement('div');
    
    // Copy computed styles
    const computedStyle = window.getComputedStyle(this.originalElement);
    const stylesToCopy = [
      'font-family', 'font-size', 'font-weight', 'font-style',
      'line-height', 'letter-spacing', 'word-spacing', 'text-transform',
      'padding', 'margin', 'border', 'box-sizing',
      'white-space', 'word-wrap', 'word-break', 'overflow-wrap',
      'text-align', 'direction', 'unicode-bidi',
      'width', 'min-width', 'max-width'
    ];

    stylesToCopy.forEach(property => {
      const value = computedStyle.getPropertyValue(property);
      if (value) {
        mirror.style.setProperty(property, value);
      }
    });

    // Position mirror off-screen
    mirror.style.position = 'absolute';
    mirror.style.left = '-9999px';
    mirror.style.top = '-9999px';
    mirror.style.visibility = 'hidden';
    mirror.style.pointerEvents = 'none';
    mirror.style.zIndex = '-1';
    
    // For textarea, we need to match the scrollable area
    if (this.isTextarea) {
      const textarea = this.originalElement as HTMLTextAreaElement;
      mirror.style.height = textarea.scrollHeight + 'px';
      mirror.style.overflow = 'hidden';
    }

    // Add to DOM
    document.body.appendChild(mirror);
    
    return mirror;
  }

  updateText(text: string): void {
    this.mirror.textContent = text;
  }

  getClientRectsForRange(offset: number, length: number): ClientRect[] {
    if (offset < 0 || length <= 0) {
      return [];
    }

    const textContent = this.mirror.textContent || '';
    if (offset >= textContent.length) {
      return [];
    }

    const endOffset = Math.min(offset + length, textContent.length);
    
    try {
      // Create a range for the specific text slice
      const range = document.createRange();
      const walker = document.createTreeWalker(
        this.mirror,
        NodeFilter.SHOW_TEXT,
        null
      );

      let currentOffset = 0;
      let startNode: Text | null = null;
      let endNode: Text | null = null;
      let startNodeOffset = 0;
      let endNodeOffset = 0;

      let node: Text | null;
      while (node = walker.nextNode() as Text) {
        const nodeLength = node.textContent?.length || 0;
        
        if (!startNode && currentOffset + nodeLength >= offset) {
          startNode = node;
          startNodeOffset = offset - currentOffset;
        }
        
        if (!endNode && currentOffset + nodeLength >= endOffset) {
          endNode = node;
          endNodeOffset = endOffset - currentOffset;
          break;
        }
        
        currentOffset += nodeLength;
      }

      if (!startNode || !endNode) {
        return [];
      }

      range.setStart(startNode, startNodeOffset);
      range.setEnd(endNode, endNodeOffset);

      // Get client rects
      const rects = range.getClientRects();
      const result: ClientRect[] = [];
      
      for (let i = 0; i < rects.length; i++) {
        const rect = rects[i];
        result.push({
          left: rect.left,
          top: rect.top,
          right: rect.right,
          bottom: rect.bottom,
          width: rect.width,
          height: rect.height
        });
      }

      return result;
    } catch (error) {
      console.warn('Failed to get client rects for range:', error);
      return [];
    }
  }

  getClientRectsForText(text: string, searchText: string): ClientRect[] {
    const index = text.indexOf(searchText);
    if (index === -1) {
      return [];
    }
    
    return this.getClientRectsForRange(index, searchText.length);
  }

  getBoundingClientRect(): ClientRect {
    const rect = this.mirror.getBoundingClientRect();
    return {
      left: rect.left,
      top: rect.top,
      right: rect.right,
      bottom: rect.bottom,
      width: rect.width,
      height: rect.height
    };
  }

  destroy(): void {
    if (this.mirror.parentNode) {
      this.mirror.parentNode.removeChild(this.mirror);
    }
  }

  // Helper method to get the position of a character at a specific offset
  getCharacterPosition(offset: number): { x: number; y: number } | null {
    if (offset < 0) return null;
    
    const textContent = this.mirror.textContent || '';
    if (offset >= textContent.length) {
      // Position at the end
      offset = textContent.length;
    }

    try {
      const range = document.createRange();
      const walker = document.createTreeWalker(
        this.mirror,
        NodeFilter.SHOW_TEXT,
        null
      );

      let currentOffset = 0;
      let targetNode: Text | null = null;
      let targetOffset = 0;

      let node: Text | null;
      while (node = walker.nextNode() as Text) {
        const nodeLength = node.textContent?.length || 0;
        
        if (currentOffset + nodeLength >= offset) {
          targetNode = node;
          targetOffset = offset - currentOffset;
          break;
        }
        
        currentOffset += nodeLength;
      }

      if (!targetNode) {
        return null;
      }

      range.setStart(targetNode, targetOffset);
      range.setEnd(targetNode, targetOffset);

      const rect = range.getBoundingClientRect();
      return {
        x: rect.left,
        y: rect.top
      };
    } catch (error) {
      console.warn('Failed to get character position:', error);
      return null;
    }
  }
}
