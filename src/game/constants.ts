export const VIEW_W = 480;
export const VIEW_H = 270;
export const TILE = 16;

export const UI = {
  panel: 0x27313e,
  panelDark: 0x151d27,
  panelLight: 0x4a5a6e,
  border: 0x8fa3b8,
  borderLight: 0xd7e6f5,
  text: '#eef6ff',
  dim: '#a9bfd4',
  gold: '#ffd98a',
  warm: 0xffc26a,
} as const;

export const FONT_PIXEL = '"Press Start 2P"';
export const FONT_BODY = '"VT323"';

export type Facing = 'down' | 'up' | 'left' | 'right';
