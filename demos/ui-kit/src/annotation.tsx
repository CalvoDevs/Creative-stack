import { useEffect, useRef, useState } from 'react';
import type Konva from 'konva';
import { Download, MapPin } from 'lucide-react';
import { Circle, Group, Layer, Line, Rect, Stage, Text } from 'react-konva';
import { annotationKey, board, boundAnnotation, type Position } from './behavior';

const marks = [
  { id: 'A', x: 96, y: 72, color: '#f7d48b' },
  { id: 'B', x: 226, y: 126, color: '#bce6cb' },
];

export function AnnotationEditor() {
  const container = useRef<HTMLDivElement>(null);
  const stage = useRef<Konva.Stage>(null);
  const [width, setWidth] = useState(board.width);
  const [positions, setPositions] = useState<Position[]>(marks);
  const [selected, setSelected] = useState(0);
  const [exportError, setExportError] = useState(false);
  const scale = width / board.width;
  const pos = positions[selected];

  useEffect(() => {
    const element = container.current!;
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  function move(index: number, position: Position) {
    setPositions(items => items.map((item, i) => i === index ? position : item));
  }

  function exportPng() {
    setExportError(false);
    try {
      const url = stage.current!.toDataURL({ pixelRatio: 2 / scale });
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = 'plano-anotado.png';
      anchor.click();
    } catch {
      setExportError(true);
    }
  }

  return (
    <section className="panel editor" aria-labelledby="editor-title">
      <div className="editor-controls">
        <header className="panel-head">
          <p className="eyebrow"><MapPin size={17} aria-hidden="true" /> 03 / Konva</p>
          <h2 id="editor-title">Plano de anotaciones</h2>
          <p id="editor-help">Elegí una marca o arrastrala sobre el plano. Con el foco en su botón, usá las flechas para moverla 4 px o Mayús + flecha para moverla 16 px.</p>
        </header>
        <div className="controls" role="group" aria-label="Marcas del plano" aria-describedby="editor-help">
          {marks.map(({ id }, index) => (
            <button type="button" key={id} className="control mark-control" aria-pressed={selected === index}
              onClick={() => setSelected(index)} onKeyDown={event => {
                if (selected !== index) return;
                const next = annotationKey(positions[index], event.key, event.shiftKey);
                if (!next) return;
                event.preventDefault();
                move(index, next);
              }}>
              Marca {id}
            </button>
          ))}
        </div>
        <p className="readout position" role="status">Marca {marks[selected].id}: x {Math.round(pos.x)}, y {Math.round(pos.y)}</p>
        <button type="button" className="control export" onClick={exportPng}><Download size={17} aria-hidden="true" /> Descargar PNG</button>
        {exportError && <p role="alert">No se pudo descargar el PNG.</p>}
      </div>
      <div className="board" ref={container} aria-hidden="true">
        <Stage ref={stage} width={width} height={board.height * scale} scaleX={scale} scaleY={scale}>
          <Layer>
            <Rect width={board.width} height={board.height} fill="#1e3434" />
            {Array.from({ length: 15 }, (_, i) => <Line key={i} points={[i * 26, 0, i * 26, board.height]} stroke="#38504c" strokeWidth={0.6} />)}
            {Array.from({ length: 9 }, (_, i) => <Line key={i} points={[0, i * 26, board.width, i * 26]} stroke="#38504c" strokeWidth={0.6} />)}
            <Line points={[49, 169, 78, 54, 274, 54, 311, 168, 49, 169]} stroke="#b6cbbf" strokeWidth={1.5} />
            <Line points={[178, 54, 178, 169]} stroke="#9ab3a8" strokeWidth={1} dash={[3, 4]} />
            <Text x={18} y={18} text="PLANO / 01" fill="#b6cbbf" fontFamily="monospace" fontSize={11} />
            {marks.map(({ id, color }, index) => (
              <Group key={id} {...positions[index]} draggable
                dragBoundFunc={point => {
                  const bounded = boundAnnotation({ x: point.x / scale, y: point.y / scale });
                  return { x: bounded.x * scale, y: bounded.y * scale };
                }}
                onPointerDown={() => setSelected(index)}
                onDragStart={() => setSelected(index)}
                onDragEnd={event => move(index, boundAnnotation(event.target.position()))}>
                <Rect width={board.markSize} height={board.markSize} fill="transparent" />
                <Circle x={22} y={22} radius={selected === index ? 17 : 14} fill={color} stroke={selected === index ? '#fff' : color} strokeWidth={2} />
                <Text width={44} height={44} text={id} align="center" verticalAlign="middle" fontSize={16} fontStyle="bold" fill="#17252a" listening={false} />
              </Group>
            ))}
          </Layer>
        </Stage>
      </div>
    </section>
  );
}
