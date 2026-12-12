export type UiToPluginMessage =
  | {
      type: 'insert-svg';
      svg: string;
      name: string;
      replaceSelection?: boolean;
    }
  | {
      type: 'insert-set';
      items: { svg: string; name: string }[];
      cols: number;
      gap: number;
      setName: string;
    }
  | { type: 'notify'; message: string }
  | { type: 'request-selection' }
  | { type: 'close' };

export type PluginToUiMessage =
  | {
      type: 'selection-change';
      hasSelection: boolean;
      name?: string;
      width?: number;
      height?: number;
    }
  | { type: 'insert-done'; count: number }
  | { type: 'error'; message: string };

