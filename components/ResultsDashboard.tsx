
import React, { useState } from 'react';
import { GradedSegment } from '../services/graderLogic';
import JSZip from 'jszip';

interface ResultsDashboardProps {
  audioBuffers: Record<string, AudioBuffer>;
  segments: GradedSegment[];
  onReset: () => void;
}

const getMidiNoteName = (midi: number): string => {
  if (midi <= 0) return 'N/A';
  const names = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
  const rounded = Math.round(midi);
  const octave = Math.floor(rounded / 12) - 1;
  const name = names[rounded % 12];
  return `${name}${octave}`;
};

function bufferToWavBlob(buffer: AudioBuffer, startSample: number, endSample: number): Blob {
  const numChannels = 1;
  const sampleRate = buffer.sampleRate;
  const length = endSample - startSample;
  const wavBuffer = new ArrayBuffer(44 + length * 2);
  const view = new DataView(wavBuffer);
  const channelData = buffer.getChannelData(0);

  const writeString = (offset: number, string: string) => {
    for (let i = 0; i < string.length; i++) {
      view.setUint8(offset + i, string.charCodeAt(i));
    }
  };

  writeString(0, 'RIFF');
  view.setUint32(4, 32 + length * 2, true);
  writeString(8, 'WAVE');
  writeString(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * numChannels * 2, true);
  view.setUint16(32, numChannels * 2, true);
  view.setUint16(34, 16, true);
  writeString(36, 'data');
  view.setUint32(40, length * 2, true);

  let offset = 44;
  for (let i = startSample; i < endSample; i++) {
    let s = Math.max(-1, Math.min(1, channelData[i]));
    view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7FFF, true);
    offset += 2;
  }

  return new Blob([wavBuffer], { type: 'audio/wav' });
}

export const ResultsDashboard: React.FC<ResultsDashboardProps> = ({ audioBuffers, segments, onReset }) => {
  const [isZipping, setIsZipping] = useState(false);
  const [zipProgress, setZipProgress] = useState(0);

  const counts = {
    A: segments.filter(s => s.layer === 'A').length,
    B: segments.filter(s => s.layer === 'B').length,
    C: segments.filter(s => s.layer === 'C').length,
  };

  const handleDownloadZip = async () => {
    setIsZipping(true);
    setZipProgress(0);
    const zip = new JSZip();
    
    const datasetFolder = zip.folder("dataset");
    const trainFolder = datasetFolder?.folder("train/wav");
    const rejectedFolder = datasetFolder?.folder("rejected/wav");
    const reportFolder = zip.folder("report");
    const metaFolder = datasetFolder?.folder("metadata");

    const manifestRecords = [];
    for (let i = 0; i < segments.length; i++) {
      const seg = segments[i];
      const buffer = audioBuffers[seg.source_id];
      if (!buffer) continue;

      const wavBlob = bufferToWavBlob(buffer, seg.start_sample, seg.end_sample);
      const fname = `${seg.layer}__${seg.source_id}__seg${seg.segment_id.replace('seg_', '')}__t${seg.start_time_s.toFixed(2)}-${seg.end_time_s.toFixed(2)}.wav`;
      
      if (seg.layer === 'C') {
        rejectedFolder?.folder(seg.pitch_bin)?.file(fname, wavBlob);
      } else {
        trainFolder?.folder(seg.pitch_bin)?.file(fname, wavBlob);
      }

      manifestRecords.push({
        export_path: `dataset/${seg.layer === 'C' ? 'rejected' : 'train'}/wav/${seg.pitch_bin}/${fname}`,
        layer: seg.layer,
        pitch_bin: seg.pitch_bin,
        pitch_hz: seg.features.pitch_median_hz.toFixed(1),
        pitch_min: seg.features.pitch_min_hz.toFixed(1),
        pitch_max: seg.features.pitch_max_hz.toFixed(1),
        pitch_midi: seg.features.pitch_midi.toFixed(2),
        pitch_source: seg.features.pitch_source,
        source_file: seg.source_file,
        source_id: seg.source_id,
        segment_id: seg.segment_id,
        start_time_s: seg.start_time_s,
        end_time_s: seg.end_time_s,
        allow_duplication: seg.allow_duplication,
        max_duplication: seg.max_duplication
      });
      
      setZipProgress(Math.floor(((i + 1) / segments.length) * 100));
    }

    const csvHeader = "export_path,layer,pitch_bin,pitch_hz,pitch_min,pitch_max,pitch_midi,pitch_source,source_file,source_id,segment_id,start_time_s,end_time_s,allow_duplication,max_duplication\n";
    const manifestCsvRows = manifestRecords.map(r => 
      `${r.export_path},${r.layer},${r.pitch_bin},${r.pitch_hz},${r.pitch_min},${r.pitch_max},${r.pitch_midi},${r.pitch_source},"${r.source_file}",${r.source_id},${r.segment_id},${r.start_time_s},${r.end_time_s},${r.allow_duplication},${r.max_duplication}`
    ).join("\n");
    metaFolder?.file("manifest.csv", csvHeader + manifestCsvRows);

    const fullReportHeader = "source_file,source_id,segment_id,start_time_s,end_time_s,duration_s,pitch_bin,pitch_median_hz,pitch_min_hz,pitch_max_hz,pitch_midi,pitch_source,layer,hf_ratio,hf_flatness,noise_hf_ratio,voiced_ratio,jitter_mad,octave_jumps,clip_ratio,rms_db\n";
    const fullReportRows = segments.map(s => 
      `"${s.source_file}",${s.source_id},${s.segment_id},${s.start_time_s},${s.end_time_s},${s.duration_s},${s.pitch_bin},${s.features.pitch_median_hz.toFixed(2)},${s.features.pitch_min_hz.toFixed(2)},${s.features.pitch_max_hz.toFixed(2)},${s.features.pitch_midi.toFixed(2)},${s.features.pitch_source},${s.layer},${s.features.hf_ratio},${s.features.hf_flatness},${s.features.noise_hf_ratio},${s.features.voiced_ratio},${s.features.jitter_mad},${s.features.octave_jumps},${s.features.clip_ratio},${s.features.rms_db}`
    ).join("\n");
    reportFolder?.file("segments_report.csv", fullReportHeader + fullReportRows);
    
    const bins = Array.from(new Set(segments.map(s => s.pitch_bin)));
    let binSummary = "Pitch Bin Distribution (Native RMVPE Aligned):\n";
    bins.forEach(bin => {
      const binSegs = segments.filter(s => s.pitch_bin === bin);
      const a = binSegs.filter(s => s.layer === 'A').length;
      const b = binSegs.filter(s => s.layer === 'B').length;
      const c = binSegs.filter(s => s.layer === 'C').length;
      binSummary += `${bin}: total=${binSegs.length}, A=${a}, B=${b}, C=${c}\n`;
    });

    const summary = `RVC Dataset Grader Summary\nTotal Segments: ${segments.length}\nLayer A: ${counts.A}\nLayer B: ${counts.B}\nLayer C: ${counts.C}\n\n${binSummary}\nDefault Rules: Low (<130Hz), Mid (130-196Hz), Passaggio (196-330Hz), HighMix (330-494Hz), High (>494Hz), Unvoiced (0Hz)`;
    reportFolder?.file("summary.txt", summary);

    const content = await zip.generateAsync({ type: "blob" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(content);
    link.download = `rvc_batch_dataset_${new Date().getTime()}.zip`;
    link.click();
    
    setIsZipping(false);
  };

  const getLayerColor = (layer: string) => {
    switch(layer) {
      case 'A': return 'bg-emerald-500/20 text-emerald-400 border-emerald-500/50';
      case 'B': return 'bg-amber-500/20 text-amber-400 border-amber-500/50';
      case 'C': return 'bg-rose-500/20 text-rose-400 border-rose-500/50';
      default: return 'bg-slate-500/20 text-slate-400 border-slate-500/50';
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4">
        <div>
          <h2 className="text-3xl font-bold text-white">Pitch-Binned Batch Analysis</h2>
          <p className="text-slate-400">
            {segments.length} segments graded relative to RMVPE-extracted pitch zones.
          </p>
        </div>
        
        <div className="flex items-center space-x-4">
          <button onClick={onReset} className="text-slate-400 hover:text-white text-sm font-medium underline">Clear Batch</button>
          <button 
            onClick={handleDownloadZip}
            disabled={isZipping}
            className={`flex items-center space-x-2 px-6 py-3 rounded-xl font-bold transition-all shadow-lg ${
              isZipping ? 'bg-slate-800 text-slate-500 cursor-not-allowed' : 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-emerald-500/20'
            }`}
          >
            {isZipping ? <span>Packaging {zipProgress}%</span> : <span>Download Dataset (.zip)</span>}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <StatCard title="Total Count" value={segments.length} icon="fa-list-ol" color="text-blue-400" />
        <StatCard title="Layer A" value={counts.A} icon="fa-gem" color="text-emerald-400" />
        <StatCard title="Layer B" value={counts.B} icon="fa-vials" color="text-amber-400" />
        <StatCard title="Layer C" value={counts.C} icon="fa-radiation" color="text-rose-400" />
      </div>

      <div className="bg-slate-900/50 rounded-2xl border border-slate-800 overflow-hidden shadow-2xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-800/50 text-slate-400 text-xs uppercase tracking-widest font-bold">
                <th className="px-6 py-4">Source</th>
                <th className="px-6 py-4">Bin</th>
                <th className="px-6 py-4">Pitch (MIDI)</th>
                <th className="px-6 py-4">Range (Hz)</th>
                <th className="px-6 py-4">Backend</th>
                <th className="px-6 py-4">Layer</th>
                <th className="px-6 py-4">Dup</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {segments.map((seg, idx) => (
                <tr key={`${seg.source_id}_${idx}`} className="hover:bg-slate-800/30 transition-colors group">
                  <td className="px-6 py-4">
                    <div className="max-w-[150px] truncate text-slate-400 text-xs font-mono" title={seg.source_file}>{seg.source_file}</div>
                  </td>
                  <td className="px-6 py-4">
                    <span className="text-blue-400 text-xs font-bold uppercase tracking-wider">{seg.pitch_bin}</span>
                  </td>
                  <td className="px-6 py-4">
                    <span className="text-white font-bold">{getMidiNoteName(seg.features.pitch_midi)}</span>
                    <span className="text-slate-500 ml-2 text-xs">({seg.features.pitch_midi.toFixed(1)})</span>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex flex-col">
                      <span className="text-white text-xs font-mono">{seg.features.pitch_median_hz.toFixed(0)}</span>
                      <span className="text-slate-500 text-[10px]">{seg.features.pitch_min_hz.toFixed(0)}-{seg.features.pitch_max_hz.toFixed(0)}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded border ${seg.features.pitch_source === 'rmvpe_infer' ? 'bg-purple-500/20 text-purple-400 border-purple-500/50' : 'bg-amber-500/20 text-amber-400 border-amber-500/50'}`}>
                      {seg.features.pitch_source === 'rmvpe_infer' ? 'RMVPE' : 'PYIN'}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <span className={`px-3 py-1 rounded-full text-[10px] font-bold border ${getLayerColor(seg.layer)}`}>{seg.layer}</span>
                  </td>
                  <td className="px-6 py-4">
                    <span className={`text-xs font-bold ${seg.allow_duplication ? 'text-emerald-500' : 'text-slate-600'}`}>{seg.allow_duplication ? '2x' : '1x'}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

const StatCard: React.FC<{ title: string; value: string | number; icon: string; color: string }> = ({ title, value, icon, color }) => (
  <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl shadow-lg">
    <div className="flex justify-between items-start mb-4">
      <span className="text-xs text-slate-500 uppercase font-bold tracking-widest">{title}</span>
      <i className={`fas ${icon} ${color}`}></i>
    </div>
    <div className="text-3xl font-bold text-white">{value}</div>
  </div>
);
