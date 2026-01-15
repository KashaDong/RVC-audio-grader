
import React, { useState } from 'react';

interface FileUploaderProps {
  onFilesSelect: (files: File[]) => void;
}

export const FileUploader: React.FC<FileUploaderProps> = ({ onFilesSelect }) => {
  const [isDragging, setIsDragging] = useState(false);

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragover') setIsDragging(true);
    else setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      onFilesSelect(Array.from(e.dataTransfer.files));
    }
  };

  const handleInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      onFilesSelect(Array.from(e.target.files));
    }
  };

  return (
    <div className="max-w-3xl mx-auto">
      <div 
        className={`relative group border-4 border-dashed rounded-3xl p-12 transition-all duration-300 flex flex-col items-center justify-center space-y-6 ${
          isDragging 
            ? 'border-blue-500 bg-blue-500/10 shadow-[0_0_40px_rgba(59,130,246,0.2)] scale-105' 
            : 'border-slate-800 hover:border-slate-700 bg-slate-900/30'
        }`}
        onDragOver={handleDrag}
        onDragLeave={handleDrag}
        onDrop={handleDrop}
      >
        <div className="w-24 h-24 bg-slate-800 rounded-full flex items-center justify-center text-slate-400 group-hover:text-blue-400 group-hover:bg-slate-700 transition-colors">
          <i className="fas fa-layer-group text-4xl"></i>
        </div>
        
        <div className="text-center">
          <h3 className="text-2xl font-bold text-white mb-2">Drop Batch Vocal Tracks</h3>
          <p className="text-slate-400 max-w-sm mx-auto">
            Select one or more WAV/FLAC files. We will process the entire batch deterministically and package them for RVC training.
          </p>
        </div>

        <label className="cursor-pointer bg-blue-600 hover:bg-blue-500 text-white px-8 py-3 rounded-xl font-bold transition-all shadow-lg hover:shadow-blue-500/30 active:scale-95">
          Select Files
          <input type="file" className="hidden" accept="audio/*" multiple onChange={handleInput} />
        </label>
        
        <div className="grid grid-cols-3 gap-4 w-full mt-8">
          <div className="bg-slate-800/50 p-3 rounded-lg text-center">
            <p className="text-xs text-slate-500 uppercase font-bold mb-1">Batch Ready</p>
            <p className="text-sm text-blue-400">Multi-File Processing</p>
          </div>
          <div className="bg-slate-800/50 p-3 rounded-lg text-center">
            <p className="text-xs text-slate-500 uppercase font-bold mb-1">Layering</p>
            <p className="text-sm text-emerald-400">A/B/C Sorting</p>
          </div>
          <div className="bg-slate-800/50 p-3 rounded-lg text-center">
            <p className="text-xs text-slate-500 uppercase font-bold mb-1">Package</p>
            <p className="text-sm text-purple-400">Merged Export</p>
          </div>
        </div>
      </div>
    </div>
  );
};
