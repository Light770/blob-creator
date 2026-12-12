/// <reference types="vite/client" />

declare const __html__: string;

interface ChildrenMixin {
  readonly children: readonly SceneNode[];
  appendChild(child: SceneNode): void;
  insertChild(index: number, child: SceneNode): void;
}

interface SceneNode {
  readonly id: string;
  name: string;
  x: number;
  y: number;
  readonly width: number;
  readonly height: number;
  readonly parent: (BaseNode & ChildrenMixin) | null;
  remove(): void;
}

interface BaseNode {
  readonly id: string;
  name: string;
}

interface FrameNode extends SceneNode, ChildrenMixin {
  readonly type: 'FRAME';
}

interface PageNode extends BaseNode, ChildrenMixin {
  selection: readonly SceneNode[];
}

interface ShowUIOptions {
  width?: number;
  height?: number;
  themeColors?: boolean;
  title?: string;
}

interface NotificationOptions {
  timeout?: number;
  error?: boolean;
}

interface PluginAPI {
  readonly currentPage: PageNode;
  readonly viewport: {
    center: { x: number; y: number };
    scrollAndZoomIntoView(nodes: readonly SceneNode[]): void;
  };
  readonly ui: {
    postMessage(pluginMessage: unknown): void;
    onmessage: ((pluginMessage: unknown) => void) | undefined;
    resize(width: number, height: number): void;
  };
  showUI(html: string, options?: ShowUIOptions): void;
  createNodeFromSvg(svg: string): FrameNode;
  notify(message: string, options?: NotificationOptions): { cancel(): void };
  on(type: 'selectionchange', callback: () => void): void;
  closePlugin(message?: string): void;
}

declare const figma: PluginAPI;

