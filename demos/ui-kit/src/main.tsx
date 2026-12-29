import { createRoot } from 'react-dom/client';
import { ArrowUpRight, ChartNoAxesCombined, ScanLine, Terminal } from 'lucide-react';
import { Calls, VolumeChart } from './proofs';
import { AnnotationEditor } from './annotation';
import './styles.css';

function App() {
  return (
    <>
      <a className="skip" href="#main">Saltar al contenido</a>
      <header className="wrap masthead">
        <span className="brand"><ScanLine size={20} aria-hidden="true" /> Cuaderno de pruebas</span>
        <a className="text-link" href="./deck.html">Ver presentación <ArrowUpRight size={16} aria-hidden="true" /></a>
      </header>
      <main className="wrap" id="main">
        <div className="intro">
          <p className="eyebrow"><span className="signal" /> Recursos de X / UI</p>
          <h1>Banco de interfaces</h1>
          <p>Una llamada de herramienta, una serie de datos y un plano editable. Los ejemplos funcionan en local con datos de prueba.</p>
        </div>
        <div className="proof-grid">
          <section className="panel calls" aria-labelledby="calls-title">
            <header className="panel-head">
              <p className="eyebrow"><Terminal size={17} aria-hidden="true" /> 01 / affectUI</p>
              <h2 id="calls-title">Llamadas de herramientas</h2>
              <p>Abrí una llamada para ver sus argumentos. Reintentá la que falló.</p>
            </header>
            <Calls />
          </section>
          <section className="panel chart-panel" aria-labelledby="chart-title">
            <header className="panel-head">
              <p className="eyebrow"><ChartNoAxesCombined size={17} aria-hidden="true" /> 02 / EvilCharts</p>
              <h2 id="chart-title">Recortes procesados</h2>
              <p>Seis días de muestra. La serie se dibuja sin animación.</p>
            </header>
            <VolumeChart />
          </section>
          <AnnotationEditor />
        </div>
      </main>
      <footer className="wrap foot">Iconos: <a href="./licenses/Lucide-ISC-MIT.txt">Lucide</a>. Tipografía: <a href="./licenses/Archivo-OFL.txt">Archivo</a>. <a href="./licenses/affectUI-MIT.txt">affectUI</a> y <a href="./licenses/EvilCharts-MIT.txt">EvilCharts</a> (MIT).</footer>
    </>
  );
}

createRoot(document.getElementById('root')!).render(<App />);
