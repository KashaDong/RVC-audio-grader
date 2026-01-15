
import React from 'react';

interface LayoutProps {
  children: React.ReactNode;
  activeTab: 'ui' | 'python';
  onTabChange: (tab: 'ui' | 'python') => void;
}

export const Layout: React.FC<LayoutProps> = ({ children, activeTab, onTabChange }) => {
  return (
    <div className="min-h-screen bg-slate-950 text-slate-200">
      <header className="border-b border-slate-800 bg-slate-900/50 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col md:flex-row justify-between items-center gap-4">
          <div className="flex items-center space-x-3">
            <div className="bg-blue-600 p-2 rounded-lg shadow-lg shadow-blue-500/20">
              <i className="fas fa-wave-square text-white text-xl"></i>
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight text-white">RVC Audio Grader Pro</h1>
              <p className="text-xs text-slate-400 uppercase tracking-widest font-semibold">Signal-Processing Grade Engine</p>
            </div>
          </div>
          
          <nav className="flex space-x-1 bg-slate-800 p-1 rounded-xl">
            <button
              onClick={() => onTabChange('ui')}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                activeTab === 'ui' ? 'bg-blue-600 text-white shadow-lg' : 'text-slate-400 hover:text-white hover:bg-slate-700'
              }`}
            >
              <i className="fas fa-microscope mr-2"></i>
              Interactive Grader
            </button>
            <button
              onClick={() => onTabChange('python')}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                activeTab === 'python' ? 'bg-blue-600 text-white shadow-lg' : 'text-slate-400 hover:text-white hover:bg-slate-700'
              }`}
            >
              <i className="fab fa-python mr-2"></i>
              CLI Source (Python)
            </button>
          </nav>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {children}
      </main>

      <footer className="border-t border-slate-900 bg-slate-950 py-8 mt-12">
        <div className="max-w-7xl mx-auto px-4 text-center text-slate-500 text-sm">
          <p>© 2024 RVC Audio Grader Pro • Non-ML Production Grader • Built for Audio Engineers</p>
        </div>
      </footer>
    </div>
  );
};
