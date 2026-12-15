import React, { useState } from 'react';
import { Box, Check, Copy, Download, FileCode2, Image as ImageIcon, Mic, Play, Sparkles } from 'lucide-react';
import { createClient } from '@supabase/supabase-js';

const sbUrl = import.meta.env.VITE_SUPABASE_URL || '';
const sbKey = import.meta.env.VITE_SUPABASE_ANON_KEY || '';
const supabase = sbUrl && sbKey ? createClient(sbUrl, sbKey) : null;

const PRESETS = [
  { name: 'Brida Mecánica', code: 'base = box(40, 20, 4) | bevel(width=0.5, edges=vertical) | cut(cyl(5, 10))' },
  { name: 'Carcasa Hueca', code: 'caja = box(60, 40, 20) | bevel(width=1.5, edges=vertical) | shell(thickness=2.0, open=top)' },
  { name: 'Disco Ranurado', code: 'disco = cyl(25, 6) | cut(cyl(6, 10)) | cut(cyl(2.5, 10), at=[(14,0,0), (-14,0,0), (0,14,0), (0,-14,0)])' },
];

export default function App() {
  const [code, setCode] = useState(PRESETS[0].code);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('⚙️ Motor CAD 3D Sculta WebAssembly listo · Escribe o dicta código Sculta-Pipe para generar STL, GLB, Plano SVG y Render 4 Vistas.');
  const [svgMarkup, setSvgMarkup] = useState('');
  const [pngUrl, setPngUrl] = useState('');
  const [glbBytes, setGlbBytes] = useState<Uint8Array | null>(null);
  const [stlBytes, setStlBytes] = useState<Uint8Array | null>(null);
  const [copied, setCopied] = useState(false);

  const compile3D = async () => {
    setBusy(true);
    setStatus('⚡ Compilando geometría 3D en WebAssembly...');
    try {
      const mod: any = await import('sculta-3d');
      const [glb, stl, svg, png] = await Promise.all([
        mod.exportMesh(code, 'glb', { strict: true }),
        mod.exportMesh(code, 'stl', { strict: true }),
        mod.drawSvg(code),
        mod.renderPng(code, 512),
      ]);
      setGlbBytes(glb);
      setStlBytes(stl);
      setSvgMarkup(typeof svg === 'string' ? svg : new TextDecoder().decode(svg));
      setPngUrl(URL.createObjectURL(new Blob([png], { type: 'image/png' })));
      setStatus(`✅ Pieza 3D compilada al 100% (GLB: ${Math.max(1, Math.round(glb.length / 1024))} KB · STL: ${Math.max(1, Math.round(stl.length / 1024))} KB · Plano SVG y Render 4 Vistas listos).`);

      if (supabase) {
        void supabase.from('cisner_master_executions').insert({
          department: 'SCULTA STUDIO PRO · CAD 3D',
          order_prompt: code,
          output_result: 'Pieza 3D compilada y exportada (GLB/STL/SVG/PNG)',
          steps_completed: 8,
        });
      }
    } catch (e: any) {
      setStatus(`⚠️ Error Sculta-Pipe: ${e?.message || String(e)}`);
    } finally {
      setBusy(false);
    }
  };

  const downloadFile = (data: Uint8Array | string | null, filename: string, mime: string) => {
    if (!data) return;
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([data], { type: mime }));
    a.download = filename;
    a.click();
  };

  const dictateCode = () => {
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) return;
    const rec = new SR();
    rec.lang = 'es-SV';
    rec.onresult = (ev: any) => {
      const tr = String(ev.results?.[0]?.[0]?.transcript || '').toLowerCase();
      if (tr.includes('carcasa') || tr.includes('caja')) setCode(PRESETS[1].code);
      else if (tr.includes('disco') || tr.includes('rueda')) setCode(PRESETS[2].code);
      else setCode(PRESETS[0].code);
    };
    rec.start();
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-3 sm:p-6">
      <div className="max-w-6xl mx-auto space-y-4">
        <header className="rounded-2xl border border-amber-500/40 bg-slate-900/90 p-4 flex flex-wrap items-center justify-between gap-3 shadow-xl">
          <div className="flex items-center gap-3">
            <Box className="w-8 h-8 text-amber-400" />
            <div>
              <div className="text-[10px] font-extrabold uppercase tracking-wider text-amber-400">
                Motor CAD 3D Pure-Rust WebAssembly · Cero GPU · STL / GLB / SVG / PNG
              </div>
              <h1 className="text-lg sm:text-xl font-black text-white">Sculta Studio Pro · Ingeniería 3D y Planos Técnicos</h1>
            </div>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {PRESETS.map((p) => (
              <button key={p.name} onClick={() => setCode(p.code)} className="px-3 h-8 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-bold text-amber-300">{p.name}</button>
            ))}
          </div>
        </header>

        <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold text-cyan-400 inline-flex items-center gap-1.5"><FileCode2 className="w-4 h-4" />Editor Declarativo Sculta-Pipe</span>
            <div className="flex items-center gap-2">
              <button onClick={dictateCode} className="px-3 h-8 rounded-lg bg-rose-600 text-white text-xs font-bold inline-flex items-center gap-1"><Mic className="w-3.5 h-3.5" /><span>Voz</span></button>
              <button onClick={() => { navigator.clipboard?.writeText(code); setCopied(true); setTimeout(() => setCopied(false), 1400); }} className="px-3 h-8 rounded-lg bg-slate-800 text-xs font-bold inline-flex items-center gap-1">
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}<span>{copied ? 'Copiado' : 'Copiar'}</span>
              </button>
            </div>
          </div>

          <textarea rows={3} value={code} onChange={(e) => setCode(e.target.value)} className="w-full rounded-xl border border-slate-700 bg-black p-3 font-mono text-xs text-amber-200 focus:outline-none" />

          <div className="flex flex-wrap items-center justify-between gap-2">
            <button disabled={busy} onClick={() => void compile3D()} className="px-5 h-10 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 text-xs font-black inline-flex items-center gap-1.5 shadow">
              <Play className="w-4 h-4" /><span>{busy ? 'Compilando 3D...' : 'Compilar Pieza 3D + Plano SVG'}</span>
            </button>
            <div className="flex flex-wrap gap-2 text-xs font-bold">
              <button disabled={!glbBytes} onClick={() => downloadFile(glbBytes, 'pieza.glb', 'model/gltf-binary')} className="px-3 h-9 rounded-lg bg-cyan-600 disabled:opacity-40 text-white inline-flex items-center gap-1"><Download className="w-3.5 h-3.5" />GLB 3D</button>
              <button disabled={!stlBytes} onClick={() => downloadFile(stlBytes, 'pieza.stl', 'application/sla')} className="px-3 h-9 rounded-lg bg-violet-600 disabled:opacity-40 text-white inline-flex items-center gap-1"><Download className="w-3.5 h-3.5" />STL Impresión 3D</button>
              <button disabled={!svgMarkup} onClick={() => downloadFile(svgMarkup, 'plano.svg', 'image/svg+xml')} className="px-3 h-9 rounded-lg bg-emerald-600 disabled:opacity-40 text-white inline-flex items-center gap-1"><Download className="w-3.5 h-3.5" />Plano SVG</button>
            </div>
          </div>

          <div className="rounded-xl bg-black/80 border border-slate-800 px-3 py-2 text-xs font-semibold text-amber-300">{status}</div>
        </div>

        {(pngUrl || svgMarkup) && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {pngUrl && (
              <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-3 space-y-2">
                <div className="text-xs font-extrabold text-cyan-400 inline-flex items-center gap-1.5"><ImageIcon className="w-4 h-4" />Render Studio 4 Vistas (Sin GPU)</div>
                <img src={pngUrl} alt="Render 4 Vistas" className="w-full rounded-xl border border-slate-800 bg-black" />
              </div>
            )}
            {svgMarkup && (
              <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-3 space-y-2">
                <div className="text-xs font-extrabold text-emerald-400 inline-flex items-center gap-1.5"><Sparkles className="w-4 h-4" />Plano Técnico Vectorial Acotado (SVG)</div>
                <div className="w-full overflow-auto rounded-xl border border-slate-800 bg-white p-2" dangerouslySetInnerHTML={{ __html: svgMarkup }} />
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
