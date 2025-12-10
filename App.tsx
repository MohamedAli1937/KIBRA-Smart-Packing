import React, { useState, useMemo, useEffect } from 'react';
import { Layout, ArrowRight, RotateCcw, AlertCircle, Merge, Trash2, ArrowLeft, Package, Box, RefreshCw, Wand2 } from 'lucide-react';
import { Step, PackingObject, ScanSource, OptimizationResult, ScanError } from './types';
import { detectObjects, calculateOptimization } from './services/aiService';
import { ProgressBar } from './components/ProgressBar';
import { ScannerInterface } from './components/ScannerInterface';
import { ScanGroup } from './components/ScanGroup';
import { AsciiPlan } from './components/AsciiPlan';

const App = () => {
  const [currentStep, setCurrentStep] = useState<Step>('HOME');
  const [isProcessing, setIsProcessing] = useState(false);
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  
  // Data State
  const [containers, setContainers] = useState<PackingObject[]>([]);
  const [items, setItems] = useState<PackingObject[]>([]);
  const [trash, setTrash] = useState<PackingObject[]>([]);
  const [result, setResult] = useState<OptimizationResult | null>(null);
  
  // Error State
  const [error, setError] = useState<ScanError | null>(null);

  // Undo System (Simple Trash Bin)
  const undoDelete = () => {
    if (trash.length === 0) return;
    const lastDeleted = trash[trash.length - 1];
    setTrash(prev => prev.slice(0, -1));

    if (lastDeleted.type === 'container') {
      setContainers(prev => [...prev, lastDeleted]);
    } else {
      setItems(prev => [...prev, lastDeleted]);
    }
  };

  const triggerStartOver = () => {
    setShowResetConfirm(true);
  };

  const performStartOver = () => {
    setContainers([]);
    setItems([]);
    setTrash([]);
    setResult(null);
    setError(null);
    setIsProcessing(false);
    setCurrentStep('HOME');
    setShowResetConfirm(false);
  };

  // Generic Object Handlers
  const handleScan = async (file: File | null, source: ScanSource) => {
    if (!file) return;
    
    setIsProcessing(true);
    setError(null);
    
    // Determine context based on step (or if Home, assume Containers first)
    const type = currentStep === 'ITEMS' ? 'item' : 'container';
    
    try {
      const detected = await detectObjects(file, type, source);
      
      if (detected.length === 0) {
        setError({
          hasError: true,
          message: `No valid ${type} detected. Please upload a clear image containing a ${type}.`,
          canRetry: true
        });
        setIsProcessing(false);
        return;
      }

      if (type === 'container') {
        setContainers(prev => [...prev, ...detected]);
        if (currentStep === 'HOME') setCurrentStep('CONTAINERS');
      } else {
        setItems(prev => [...prev, ...detected]);
      }
      
    } catch (err) {
      setError({
        hasError: true,
        message: "Processing failed. AI could not interpret the media.",
        canRetry: true
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const handleUpdate = (id: string, updates: Partial<PackingObject>, list: 'container' | 'item') => {
    const setter = list === 'container' ? setContainers : setItems;
    setter(prev => prev.map(obj => obj.id === id ? { ...obj, ...updates } : obj));
  };

  const handleDelete = (id: string, list: 'container' | 'item') => {
    const setter = list === 'container' ? setContainers : setItems;
    // Find object to move to trash
    const objList = list === 'container' ? containers : items;
    const toDelete = objList.find(o => o.id === id);
    
    if (toDelete) {
      setTrash(prev => [...prev, toDelete]);
      setter(prev => prev.filter(o => o.id !== id));
    }
  };

  const handleDuplicate = (id: string, list: 'container' | 'item') => {
    const objList = list === 'container' ? containers : items;
    const source = objList.find(o => o.id === id);
    if (source) {
      const copy: PackingObject = { 
        ...source, 
        id: Math.random().toString(36).substring(7),
        name: source.name ? `${source.name} (Copy)` : '',
        selected: true
      };
      const setter = list === 'container' ? setContainers : setItems;
      setter(prev => [...prev, copy]);
    }
  };

  const handleMerge = (list: 'container' | 'item') => {
    const getter = list === 'container' ? containers : items;
    const setter = list === 'container' ? setContainers : setItems;
    
    const selected = getter.filter(o => o.selected);
    if (selected.length < 2) return;
    
    const master = selected[0];
    const others = selected.slice(1).map(o => o.id);
    
    // Remove others
    setter(prev => prev.filter(o => !others.includes(o.id)));
    
    alert(`Merged ${selected.length} objects into "${master.name || 'Master Object'}"`);
  };

  const toggleSelect = (id: string, list: 'container' | 'item') => {
    const setter = list === 'container' ? setContainers : setItems;
    setter(prev => prev.map(o => o.id === id ? { ...o, selected: !o.selected } : o));
  };

  // Step Navigation
  const canProceed = () => {
    if (currentStep === 'CONTAINERS') return containers.length > 0;
    if (currentStep === 'ITEMS') return items.length > 0;
    return true;
  };

  const nextStep = () => {
    if (currentStep === 'CONTAINERS') setCurrentStep('ITEMS');
    else if (currentStep === 'ITEMS') {
      // Run optimization
      setIsProcessing(true);
      setTimeout(() => {
        const res = calculateOptimization(containers, items);
        setResult(res);
        setCurrentStep('RESULTS');
        setIsProcessing(false);
      }, 1500);
    }
  };

  // Automatic "Smart" Suggestions
  useEffect(() => {
    // Mock: Check for duplicates in containers
    if (currentStep === 'CONTAINERS' && containers.length > 1) {
       // Just a simulated toast or console log for the demo requirement
    }
  }, [containers, currentStep]);

  // Renders
  const renderHeader = () => (
    <header className="bg-white/80 backdrop-blur-md border-b border-gray-200 sticky top-0 z-40 transition-all duration-200">
      <div className="max-w-5xl mx-auto px-6 h-16 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 bg-brand-600 rounded-xl flex items-center justify-center text-white font-black shadow-lg shadow-brand-200">K</div>
          <span className="font-bold text-xl tracking-tight text-slate-900">KIBRA</span>
        </div>
        
        {trash.length > 0 && (
          <button onClick={undoDelete} className="text-sm font-medium text-slate-500 hover:text-brand-600 flex items-center gap-1.5 transition-colors px-3 py-1.5 rounded-lg hover:bg-slate-100">
            <RotateCcw size={14} /> Undo Delete
          </button>
        )}
      </div>
    </header>
  );

  const renderHome = () => (
    <div className="min-h-[85vh] flex flex-col items-center justify-center p-6 relative overflow-hidden">
       {/* Background Decoration */}
       <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[800px] bg-brand-100/40 rounded-full blur-3xl -z-10 opacity-60 pointer-events-none" />

      <div className="text-center mb-16 max-w-2xl relative z-10">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-brand-50 text-brand-700 text-sm font-semibold mb-6 border border-brand-100 shadow-sm">
           <Wand2 size={14} /> AI-Powered Optimization
        </div>
        <h1 className="text-5xl md:text-6xl font-black text-slate-900 mb-6 tracking-tight leading-[1.1]">
          Smart Packing, <br/>
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-brand-600 to-blue-400">Perfectly Planned.</span>
        </h1>
        <p className="text-lg md:text-xl text-slate-500 leading-relaxed font-light">
          Upload photos of your containers and items. Let KIBRA's spatial intelligence generate the optimal packing strategy for your trip.
        </p>
      </div>
      <div className="w-full max-w-4xl relative z-10">
        <ScannerInterface onScan={handleScan} isProcessing={isProcessing} label="Container" />
      </div>
    </div>
  );

  const renderObjectStep = (type: 'container' | 'item') => {
    const list = type === 'container' ? containers : items;
    const selectedCount = list.filter(o => o.selected).length;
    
    // Group objects by Image URL
    const groupedObjects: Record<string, PackingObject[]> = {};
    list.forEach(obj => {
      if (!groupedObjects[obj.imageUrl]) {
        groupedObjects[obj.imageUrl] = [];
      }
      groupedObjects[obj.imageUrl].push(obj);
    });

    const groupKeys = Object.keys(groupedObjects);
    
    return (
      <div className="max-w-5xl mx-auto px-4 pb-32 pt-6">
        <div className="flex items-end justify-between mb-8">
          <div>
            <h2 className="text-3xl font-bold text-slate-900 capitalize tracking-tight">
              {type === 'container' ? 'My Containers' : 'Items to Pack'}
            </h2>
            <p className="text-slate-500 mt-1">
              {type === 'container' ? 'Scan your luggage, boxes, or trunk.' : 'Scan the items you need to fit inside.'}
            </p>
          </div>
          <div className="flex gap-3">
            {selectedCount > 1 && (
              <button 
                onClick={() => handleMerge(type)}
                className="flex items-center gap-2 px-4 py-2 bg-purple-50 text-purple-700 rounded-lg hover:bg-purple-100 font-semibold text-sm transition-all border border-purple-100"
              >
                <Merge size={16} /> Merge Selected
              </button>
            )}
          </div>
        </div>

        {/* List of Scan Groups */}
        {groupKeys.length > 0 ? (
          <div className="flex flex-col gap-6 mb-12">
            {groupKeys.map((imageUrl) => {
              const objects = groupedObjects[imageUrl];
              const source = objects[0].source; // Assume same source for group
              return (
                <ScanGroup
                  key={imageUrl}
                  imageUrl={imageUrl}
                  source={source}
                  objects={objects}
                  onToggleSelect={(id) => toggleSelect(id, type)}
                  onUpdate={(id, u) => handleUpdate(id, u, type)}
                  onDelete={(id) => handleDelete(id, type)}
                  onDuplicate={(id) => handleDuplicate(id, type)}
                />
              );
            })}
          </div>
        ) : (
           <div className="text-center py-20 bg-white rounded-2xl border-2 border-dashed border-gray-200 mb-8">
             <div className="w-16 h-16 bg-gray-50 rounded-full flex items-center justify-center mx-auto mb-4 text-gray-300">
               <Package size={32} />
             </div>
             <p className="text-gray-500 font-medium">No {type}s added yet.</p>
             <p className="text-sm text-gray-400 mt-1">Use the scanner below to get started.</p>
           </div>
        )}

        {/* Add More Area */}
        <div className="bg-white p-8 rounded-2xl shadow-sm border border-gray-100">
          <h3 className="text-sm font-bold text-gray-400 uppercase tracking-wider mb-6">Add More {type}s</h3>
          <ScannerInterface onScan={handleScan} isProcessing={isProcessing} label={type === 'container' ? 'Container' : 'Item'} />
        </div>

        {/* Footer Navigation */}
        <div className="fixed bottom-0 left-0 right-0 bg-white/90 backdrop-blur-lg border-t border-gray-200 p-4 z-40 shadow-[0_-4px_20px_rgba(0,0,0,0.05)]">
           <div className="max-w-5xl mx-auto flex justify-between items-center">
             <div className="flex flex-col">
               <span className="text-sm font-semibold text-slate-900">{list.length} valid objects</span>
               <span className="text-xs text-slate-500">Ready to proceed</span>
             </div>
             <button 
               onClick={nextStep}
               disabled={!canProceed()}
               className={`
                 flex items-center gap-2 px-8 py-3.5 rounded-xl font-bold text-white shadow-lg transition-all duration-300 transform
                 ${canProceed() 
                    ? 'bg-gradient-to-r from-brand-600 to-blue-500 hover:shadow-brand-200 hover:-translate-y-0.5' 
                    : 'bg-gray-300 cursor-not-allowed opacity-70'}
               `}
             >
               Next Step <ArrowRight size={18} />
             </button>
           </div>
        </div>
      </div>
    );
  };

  const renderResults = () => {
    if (!result) return null;

    return (
      <div className="max-w-4xl mx-auto px-4 pb-20 pt-6">
        <div className="flex items-center justify-between mb-8">
          <button 
            onClick={() => setCurrentStep('ITEMS')}
            className="group flex items-center gap-2 text-slate-500 hover:text-brand-600 transition-colors font-medium"
          >
            <div className="w-8 h-8 rounded-full bg-slate-100 group-hover:bg-brand-50 flex items-center justify-center transition-colors">
              <ArrowLeft size={16} />
            </div>
            Back to Items
          </button>
          <div className="text-sm font-medium text-slate-400 bg-slate-50 px-3 py-1 rounded-full border border-slate-100">
            Analysis Complete
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-8">
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex items-center justify-between hover:border-blue-200 transition-colors">
             <div>
               <p className="text-sm text-slate-500 font-semibold uppercase tracking-wide">Space Utilization</p>
               <h3 className="text-5xl font-black text-slate-900 mt-2 tracking-tight">{result.filledPercentage}%</h3>
             </div>
             <div className="w-16 h-16 bg-blue-50 text-blue-600 rounded-2xl flex items-center justify-center shadow-inner">
               <Box size={32} />
             </div>
          </div>
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex items-center justify-between hover:border-green-200 transition-colors">
             <div>
               <p className="text-sm text-slate-500 font-semibold uppercase tracking-wide">Packed Items</p>
               <div className="flex items-baseline gap-2 mt-2">
                 <h3 className="text-5xl font-black text-slate-900 tracking-tight">{result.packedCount}</h3>
                 <span className="text-xl text-slate-400 font-medium">/ {result.totalCount}</span>
               </div>
             </div>
             <div className="w-16 h-16 bg-green-50 text-green-600 rounded-2xl flex items-center justify-center shadow-inner">
               <Package size={32} />
             </div>
          </div>
        </div>

        {/* Visualization */}
        <div className="mb-10">
          <h3 className="text-lg font-bold text-slate-900 mb-4 flex items-center gap-2">
            <span className="w-1.5 h-6 bg-brand-500 rounded-full" /> Packing Layout
          </h3>
          <AsciiPlan grid={result.planGrid} />
        </div>

        {/* AI Strategy */}
        <div className="bg-gradient-to-br from-white to-brand-50/50 p-8 rounded-3xl shadow-sm border border-brand-100 mb-10 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-brand-100 rounded-bl-full opacity-50 -mr-10 -mt-10" />
          
          <h3 className="text-xl font-bold text-slate-900 mb-6 flex items-center gap-3 relative z-10">
            <span className="w-8 h-8 bg-brand-600 text-white rounded-lg flex items-center justify-center text-sm shadow-md">AI</span>
            Packing Strategy
          </h3>
          
          <p className="text-slate-700 leading-relaxed mb-8 text-lg font-light relative z-10 border-l-4 border-brand-200 pl-4">
            {result.strategy}
          </p>
          
          {result.recommendations.length > 0 && (
            <div className="relative z-10 bg-white/60 rounded-xl p-5 border border-brand-100/50">
              <h4 className="text-xs font-bold text-brand-800 uppercase tracking-widest mb-4">Smart Suggestions</h4>
              <ul className="space-y-3">
                {result.recommendations.map((rec, idx) => (
                  <li key={idx} className="flex items-start gap-3 text-sm text-slate-600 font-medium">
                    <div className="mt-1.5 w-1.5 h-1.5 rounded-full bg-brand-400 flex-shrink-0 shadow-sm" />
                    {rec}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* Start Over Button */}
        <button 
          onClick={triggerStartOver}
          className="w-full py-5 rounded-2xl border-2 border-dashed border-gray-200 text-gray-400 hover:text-brand-600 hover:border-brand-400 hover:bg-brand-50 transition-all flex items-center justify-center gap-2.5 font-bold tracking-wide group"
        >
          <RefreshCw size={20} className="group-hover:rotate-180 transition-transform duration-500" /> Start Over with New Scan
        </button>
      </div>
    );
  };

  return (
    <div className="min-h-screen font-sans bg-slate-50/50 text-slate-900 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-white to-slate-50">
      {renderHeader()}

      <main className="pt-6">
        <ProgressBar currentStep={currentStep} />
        
        {isProcessing && (
           <div className="fixed inset-0 bg-white/90 backdrop-blur-sm z-50 flex items-center justify-center flex-col animate-in fade-in duration-300">
             <div className="relative w-20 h-20 mb-6">
               <div className="absolute inset-0 border-4 border-gray-100 rounded-full" />
               <div className="absolute inset-0 border-4 border-brand-600 rounded-full border-t-transparent animate-spin" />
               <div className="absolute inset-4 bg-brand-50 rounded-full flex items-center justify-center animate-pulse">
                 <Wand2 size={24} className="text-brand-600" />
               </div>
             </div>
             <p className="text-slate-900 font-bold text-lg">Analyzing Spatial Data</p>
             <p className="text-slate-500 text-sm mt-1">Measuring dimensions & calculating volume...</p>
           </div>
        )}

        {/* Global Error Modal */}
        {error && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center px-4 bg-slate-900/40 backdrop-blur-sm">
             <div className="bg-white rounded-2xl p-8 max-w-sm w-full shadow-2xl animate-in fade-in zoom-in duration-200 border border-white/20">
               <div className="w-14 h-14 bg-red-50 text-red-500 rounded-full flex items-center justify-center mb-5 mx-auto shadow-sm">
                 <AlertCircle size={28} />
               </div>
               <h3 className="text-center text-xl font-bold text-slate-900 mb-2">Detection Failed</h3>
               <p className="text-center text-slate-500 mb-8 leading-relaxed">{error.message}</p>
               <button 
                 onClick={() => setError(null)}
                 className="w-full py-3.5 bg-slate-900 text-white rounded-xl font-bold hover:bg-slate-800 transition-all hover:shadow-lg hover:-translate-y-0.5"
               >
                 Try Again
               </button>
             </div>
          </div>
        )}

        {/* Start Over Confirmation Modal */}
        {showResetConfirm && (
          <div className="fixed inset-0 z-[70] flex items-center justify-center px-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
             <div className="bg-white rounded-2xl p-8 max-w-md w-full shadow-2xl scale-100 opacity-100 border border-white/10">
               <div className="flex items-center gap-4 mb-6">
                 <div className="w-12 h-12 bg-red-50 text-red-500 rounded-2xl flex items-center justify-center flex-shrink-0">
                   <AlertCircle size={24} />
                 </div>
                 <div>
                   <h3 className="text-xl font-bold text-slate-900">Reset Session?</h3>
                   <p className="text-sm text-slate-400 font-medium">This action cannot be undone.</p>
                 </div>
               </div>
               
               <p className="text-slate-600 mb-8 leading-relaxed bg-slate-50 p-4 rounded-xl border border-slate-100">
                 You are about to clear all scanned containers and items. Are you sure you want to start over?
               </p>
               
               <div className="flex gap-3">
                 <button 
                   onClick={() => setShowResetConfirm(false)}
                   className="flex-1 py-3.5 bg-white border border-gray-200 text-slate-700 rounded-xl font-bold hover:bg-gray-50 transition-colors"
                 >
                   Cancel
                 </button>
                 <button 
                   onClick={performStartOver}
                   className="flex-1 py-3.5 bg-red-600 text-white rounded-xl font-bold hover:bg-red-700 transition-all shadow-lg shadow-red-200 hover:shadow-red-300 hover:-translate-y-0.5"
                 >
                   Yes, Reset
                 </button>
               </div>
             </div>
          </div>
        )}

        {currentStep === 'HOME' && renderHome()}
        {currentStep === 'CONTAINERS' && renderObjectStep('container')}
        {currentStep === 'ITEMS' && renderObjectStep('item')}
        {currentStep === 'RESULTS' && renderResults()}
      </main>
    </div>
  );
};

export default App;