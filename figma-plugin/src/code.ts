import type { PluginToUiMessage, UiToPluginMessage } from './messages';

figma.showUI(__html__, { width: 780, height: 640, themeColors: true });

function postToUi(msg: PluginToUiMessage): void {
  figma.ui.postMessage(msg);
}

function sendSelectionInfo(): void {
  const selection = figma.currentPage.selection;
  if (selection.length === 1) {
    const sel = selection[0];
    postToUi({
      type: 'selection-change',
      hasSelection: true,
      name: sel.name,
      width: Math.max(16, Math.round(sel.width)),
      height: Math.max(16, Math.round(sel.height)),
    });
  } else {
    postToUi({
      type: 'selection-change',
      hasSelection: false,
    });
  }
}

sendSelectionInfo();
figma.on('selectionchange', sendSelectionInfo);

figma.ui.onmessage = (raw: unknown) => {
  const msg = raw as UiToPluginMessage;
  if (!msg || typeof msg !== 'object' || !('type' in msg)) return;

  if (msg.type === 'request-selection') {
    sendSelectionInfo();
    return;
  }

  if (msg.type === 'notify') {
    figma.notify(msg.message);
    return;
  }

  if (msg.type === 'close') {
    figma.closePlugin();
    return;
  }

  if (msg.type === 'insert-svg') {
    try {
      const node = figma.createNodeFromSvg(msg.svg);
      node.name = msg.name;

      const selection = figma.currentPage.selection;
      if (msg.replaceSelection && selection.length === 1) {
        const target = selection[0];
        const parent = target.parent;
        node.x = target.x;
        node.y = target.y;

        if (parent && 'children' in parent && 'insertChild' in parent) {
          const idx = parent.children.indexOf(target);
          if (idx >= 0) {
            parent.insertChild(idx, node);
          } else {
            parent.appendChild(node);
          }
        } else {
          figma.currentPage.appendChild(node);
        }

        const oldName = target.name;
        target.remove();
        figma.currentPage.selection = [node];
        figma.notify(`Replaced "${oldName}" with ${msg.name}`);
      } else {
        figma.currentPage.appendChild(node);
        const center = figma.viewport.center;
        node.x = Math.round(center.x - node.width / 2);
        node.y = Math.round(center.y - node.height / 2);
        figma.currentPage.selection = [node];
        figma.viewport.scrollAndZoomIntoView([node]);
        figma.notify(`Inserted ${msg.name}`);
      }

      postToUi({ type: 'insert-done', count: 1 });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to create SVG node in Figma';
      figma.notify(message, { error: true });
      postToUi({ type: 'error', message });
    }
    return;
  }

  if (msg.type === 'insert-set') {
    try {
      const created: FrameNode[] = [];
      const cols = Math.max(1, Math.round(msg.cols));
      const gap = Math.max(0, Math.round(msg.gap));

      for (const item of msg.items) {
        const node = figma.createNodeFromSvg(item.svg);
        node.name = item.name;
        created.push(node);
      }

      if (created.length === 0) return;

      const cellW = created[0].width;
      const cellH = created[0].height;
      const rows = Math.ceil(created.length / cols);
      const totalW = cols * cellW + (cols - 1) * gap;
      const totalH = rows * cellH + (rows - 1) * gap;
      const startX = Math.round(figma.viewport.center.x - totalW / 2);
      const startY = Math.round(figma.viewport.center.y - totalH / 2);

      for (let i = 0; i < created.length; i++) {
        const node = created[i];
        const col = i % cols;
        const row = Math.floor(i / cols);
        node.x = startX + col * (cellW + gap);
        node.y = startY + row * (cellH + gap);
        figma.currentPage.appendChild(node);
      }

      figma.currentPage.selection = created;
      figma.viewport.scrollAndZoomIntoView(created);
      figma.notify(`Inserted ${created.length} shapes (${msg.setName})`);
      postToUi({ type: 'insert-done', count: created.length });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to insert shape set in Figma';
      figma.notify(message, { error: true });
      postToUi({ type: 'error', message });
    }
  }
};

