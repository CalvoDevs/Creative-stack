import { useEffect, useRef, useState } from 'react';
import { FileSearch } from 'lucide-react';
import { retryFor, safeToolArgs } from './behavior';
import { ToolCallCard, type ToolCallStatus } from './components/tool-call-card';
import { EvilLineChart } from './components/evilcharts/charts/recharts-line-chart';

const exampleArgs = safeToolArgs({ carpeta: 'recortes', apiKey: 'fixture-api-key', headers: { authorization: 'Bearer fixture-auth' } });
const exampleResult = { archivos: 6 };

export function Calls() {
  const started = useRef(Date.now());
  const retryTimer = useRef<number>(undefined);
  const [attempts, setAttempts] = useState(0);
  const [status, setStatus] = useState<ToolCallStatus>('error');
  useEffect(() => () => window.clearTimeout(retryTimer.current), []);

  function retry() {
    setAttempts(n => n + 1);
    started.current = Date.now();
    setStatus('running');
    retryTimer.current = window.setTimeout(() => setStatus('success'), 650);
  }

  return (
    <div className="call-list">
      <ToolCallCard name="leer_carpeta" summary="Ejecutando" status="running" startedAt={started.current} args={exampleArgs} icon={<FileSearch />} />
      <ToolCallCard name="contar_archivos" summary="Completada" status="success" duration={240} args={exampleArgs} result={exampleResult} />
      <ToolCallCard name="indexar_recortes" summary={{ error: undefined, running: 'Ejecutando', success: 'Completada' }[status]} status={status} startedAt={started.current}
        duration={status === 'success' ? 650 : undefined} defaultOpen args={exampleArgs}
        error="La carpeta no respondió." result={status === 'success' ? exampleResult : undefined} onRetry={retryFor(status, retry)} />
      <p className="readout" role="status">Reintentos: {attempts}</p>
    </div>
  );
}

const series = [
  { dia: 'Lun', recortes: 12 }, { dia: 'Mar', recortes: 19 }, { dia: 'Mié', recortes: 16 },
  { dia: 'Jue', recortes: 24 }, { dia: 'Vie', recortes: 22 }, { dia: 'Sáb', recortes: 30 },
];
const chartConfig = { recortes: { label: 'Recortes', colors: { light: ['#125b4a'] } } };

export function VolumeChart() {
  return (
    <>
      <EvilLineChart data={series} config={chartConfig} animationType="none" className="chart-plot" chartProps={{ margin: { top: 12, left: 0, right: 16, bottom: 4 }, title: 'Recortes procesados por día' }}>
        <EvilLineChart.Grid stroke="#aebfb3" />
        <EvilLineChart.YAxis width={30} domain={[0, 32]} ticks={[0, 8, 16, 24, 32]} tick={{ fill: '#3e584f', fontSize: 12 }} />
        <EvilLineChart.XAxis dataKey="dia" interval={0} tick={{ fill: '#3e584f', fontSize: 12 }} />
        <EvilLineChart.Line dataKey="recortes" strokeWidth={3}>
          <EvilLineChart.Dot variant="border" />
        </EvilLineChart.Line>
      </EvilLineChart>
      <details className="chart-data">
        <summary>Ver valores de la serie</summary>
        <table>
          <thead><tr><th scope="col">Día</th><th scope="col">Recortes</th></tr></thead>
          <tbody>{series.map(({ dia, recortes }) => <tr key={dia}><th scope="row">{dia}</th><td>{recortes}</td></tr>)}</tbody>
        </table>
      </details>
    </>
  );
}
