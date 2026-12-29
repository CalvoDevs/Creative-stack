import {ObjectMetaField, type Exporter, type Plugin} from '@motion-canvas/core';

export const exporterId = 'pilot/png-pipe';

export default function pngPlugin(): Plugin {
  return {
    name: exporterId,
    exporters: () => [{
      id: exporterId,
      displayName: 'PNG pipe',
      meta: () => new ObjectMetaField('PNG pipe', {}),
      create: async (): Promise<Exporter> => ({
        async handleFrame(canvas, frame) {
          if (frame >= window.stickmanEnd) return;
          const data = canvas.toDataURL('image/png').slice('data:image/png;base64,'.length);
          await new Promise<void>(resolve => {
            window.acceptFrame = resolve;
            window.sendFrame(JSON.stringify({frame, data}));
          });
        },
      }),
    }],
  };
}

declare global {
  interface Window {
    sendFrame: (payload: string) => void;
    acceptFrame: () => void;
    stickmanEnd: number;
  }
}
