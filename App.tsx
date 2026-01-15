
import React, { useState, useCallback } from 'react';
import { Layout } from './components/Layout';
import { FileUploader } from './components/FileUploader';
import { ResultsDashboard } from './components/ResultsDashboard';
import { PythonSourceViewer } from './components/PythonSourceViewer';
import { processAudioBuffer, GradedSegment } from './services/graderLogic';

interface ProcessingState {
  currentFile: number;
  totalFiles: number;
  fileName: string;
}

const App: React.FC = () => {
  const [allSegments, setAllSegments] = useState<GradedSegment[]>([]);
  const [allAudioBuffers, setAllAudioBuffers] = useState<Record<string, AudioBuffer>>({});
  const [isProcessing, setIsProcessing] = useState(false);
  const [procState, setProcState] = useState<ProcessingState | null>(null);
  const [activeTab, setActiveTab] = useState<'ui' | 'python'>('ui');

  const handleFilesSelect = useCallback(async (files: File[]) => {
    setIsProcessing(true);
    setAllSegments([]);
    setAllAudioBuffers({});
    
    const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
    const accumulatedSegments: GradedSegment[] = [];
    const accumulatedBuffers: Record<string, AudioBuffer> = {};

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      setProcState({ currentFile: i + 1, totalFiles: files.length, fileName: file.name });
      
      try {
        const arrayBuffer = await file.arrayBuffer();
        const decodedBuffer = await audioCtx.decodeAudioData(arrayBuffer);
        
        const gradedSegments = await processAudioBuffer(decodedBuffer, file.name);
        
        // Add to global collections
        accumulatedSegments.push(...gradedSegments);
        // Map segments back to their buffer via source_id for slicing later
        const source_id = gradedSegments[0]?.source_id || "unknown";
        accumulatedBuffers[source_id] = decodedBuffer;
        
      } catch (error) {
        console.error(`Processing failed for ${file.name}:`, error);
      }
    }

    setAllSegments(accumulatedSegments);
    setAllAudioBuffers(accumulatedBuffers);
    setIsProcessing(false);
    setProcState(null);
  }, []);

  return (
    <Layout activeTab={activeTab} onTabChange={setActiveTab}>
      {activeTab === 'ui' ? (
        <div className="space-y-8 animate-in fade-in duration-500">
          {allSegments.length === 0 && !isProcessing && (
            <FileUploader onFilesSelect={handleFilesSelect} />
          )}
          
          {isProcessing && procState && (
            <div className="flex flex-col items-center justify-center p-20 space-y-6 bg-slate-800/50 rounded-2xl border-2 border-dashed border-blue-500/50">
              <div className="relative">
                <div className="w-16 h-16 border-4 border-slate-700 rounded-full"></div>
                <div className="absolute top-0 w-16 h-16 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
              </div>
              <div className="text-center">
                <p className="text-2xl font-bold text-white mb-2">
                  Batch Processing: {procState.currentFile} / {procState.totalFiles}
                </p>
                <p className="text-blue-400 font-medium">Analyzing: {procState.fileName}</p>
                <div className="w-64 h-2 bg-slate-700 rounded-full mt-4 overflow-hidden mx-auto">
                  <div 
                    className="h-full bg-blue-500 transition-all duration-300" 
                    style={{ width: `${(procState.currentFile / procState.totalFiles) * 100}%` }}
                  ></div>
                </div>
              </div>
            </div>
          )}

          {allSegments.length > 0 && !isProcessing && (
            <ResultsDashboard 
              audioBuffers={allAudioBuffers}
              segments={allSegments} 
              onReset={() => {
                setAllSegments([]);
                setAllAudioBuffers({});
              }}
            />
          )}
        </div>
      ) : (
        <PythonSourceViewer />
      )}
    </Layout>
  );
};

export default App;
