import { useState, useEffect, useRef } from 'react';
import ChatAssistant from './components/ChatAssistant';
import InstructionList from './components/InstructionList';
import MotorStatus from './components/MotorStatus';
import VisualBuilder from './components/VisualBuilder';
import { INITIAL_INSTRUCTIONS, MOTORS as DEFAULT_MOTORS } from './constants';
import { InstructionStep, MotorInfo, InstructionSet } from './types';
import { Activity, Bot, Settings2, X } from 'lucide-react';

export default function App() {
  const leftPanelRef = useRef<HTMLDivElement>(null);
  const [instructionSets, setInstructionSets] = useState<InstructionSet[]>([
    { id: 'default', name: '默认指令集', instructions: INITIAL_INSTRUCTIONS }
  ]);
  const [activeSetId, setActiveSetId] = useState<string>('default');
  const [activeTab, setActiveTab] = useState<'ai' | 'visual'>('visual');
  const [editingInstructionId, setEditingInstructionId] = useState<string | null>(null);
  
  const activeInstructions = instructionSets.find(s => s.id === activeSetId)?.instructions || [];

  // Export Modal State
  const [showExportModal, setShowExportModal] = useState(false);
  const [exportType, setExportType] = useState<'json' | 'hex'>('json');
  const [exportFilename, setExportFilename] = useState('motor_instructions');
  const [selectedSetsForExport, setSelectedSetsForExport] = useState<string[]>([]);

  const [motors, setMotors] = useState<MotorInfo[]>(() => {
    const saved = localStorage.getItem('motor_configs');
    if (saved) {
      try {
        const parsed = JSON.parse(saved) as MotorInfo[];
        const merged = [...parsed];
        DEFAULT_MOTORS.forEach(def => {
          if (!merged.find(m => m.id === def.id)) {
            merged.push(def);
          }
        });
        return merged.sort((a, b) => a.id - b.id);
      } catch (e) {
        return DEFAULT_MOTORS;
      }
    }
    return DEFAULT_MOTORS;
  });

  useEffect(() => {
    localStorage.setItem('motor_configs', JSON.stringify(motors));
  }, [motors]);

  const handleUpdateMotor = (updatedMotor: MotorInfo) => {
    setMotors((prev) => prev.map((m) => (m.id === updatedMotor.id ? updatedMotor : m)));
  };

  const updateActiveInstructions = (updater: (prev: InstructionStep[]) => InstructionStep[]) => {
    setInstructionSets(prevSets => prevSets.map(set => {
      if (set.id === activeSetId) {
        return { ...set, instructions: updater(set.instructions) };
      }
      return set;
    }));
  };

  const handleAddInstructions = (newInstructions: InstructionStep[]) => {
    updateActiveInstructions((prev) => [...prev, ...newInstructions]);
  };

  const handleAddSingleInstruction = (instruction: InstructionStep) => {
    updateActiveInstructions((prev) => [...prev, instruction]);
  };

  const handleDeleteInstruction = (id: string) => {
    updateActiveInstructions((prev) => prev.filter((step) => step.id !== id));
    if (editingInstructionId === id) {
      setEditingInstructionId(null);
    }
  };

  const handleUpdateInstruction = (id: string, updated: InstructionStep) => {
    updateActiveInstructions((prev) => {
      const index = prev.findIndex(step => step.id === id);
      if (index === -1) return prev;

      const oldStep = prev[index];
      const newPrev = [...prev];
      newPrev[index] = updated;

      // Synchronize Loop count between loopstart and loopend
      if ((updated.Name === 'loopstart' || updated.Name === 'loopend') && oldStep.Loop !== updated.Loop) {
        if (updated.Name === 'loopstart') {
          let depth = 0;
          for (let i = index + 1; i < newPrev.length; i++) {
            if (newPrev[i].Name === 'loopstart') depth++;
            else if (newPrev[i].Name === 'loopend') {
              if (depth === 0) {
                newPrev[i] = { ...newPrev[i], Loop: updated.Loop };
                break;
              }
              depth--;
            }
          }
        } else if (updated.Name === 'loopend') {
          let depth = 0;
          for (let i = index - 1; i >= 0; i--) {
            if (newPrev[i].Name === 'loopend') depth++;
            else if (newPrev[i].Name === 'loopstart') {
              if (depth === 0) {
                newPrev[i] = { ...newPrev[i], Loop: updated.Loop };
                break;
              }
              depth--;
            }
          }
        }
      }

      return newPrev;
    });
  };

  const handleEditInstruction = (id: string) => {
    setEditingInstructionId(id);
    setActiveTab('visual');
    
    // Scroll the left panel into view so the user can see the editing interface
    setTimeout(() => {
      leftPanelRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 50);
  };

  const handleCancelEdit = () => {
    setEditingInstructionId(null);
  };

  const handleUpdateFromVisual = (id: string, updated: InstructionStep) => {
    handleUpdateInstruction(id, updated);
    setEditingInstructionId(null);
  };

  const handleAddSet = () => {
    const newId = crypto.randomUUID();
    setInstructionSets(prev => [...prev, { id: newId, name: `新指令集 ${prev.length + 1}`, instructions: [] }]);
    setActiveSetId(newId);
  };

  const handleRenameSet = (id: string, newName: string) => {
    if (!newName.trim()) return;
    setInstructionSets(prev => prev.map(set => set.id === id ? { ...set, name: newName.trim() } : set));
  };

  const handleDeleteSet = (id: string) => {
    const remaining = instructionSets.filter(set => set.id !== id);
    if (remaining.length === 0) {
      const newId = crypto.randomUUID();
      setInstructionSets([{ id: newId, name: '默认指令集', instructions: [] }]);
      setActiveSetId(newId);
    } else {
      setInstructionSets(remaining);
      if (activeSetId === id) {
        setActiveSetId(remaining[0].id);
      }
    }
  };

  const handleImport = (content: string, type: 'json' | 'hex') => {
    try {
      // First, try to parse as JSON (since both .json and .hex might contain JSON data)
      let parsed;
      try {
        parsed = JSON.parse(content.trim());
      } catch (jsonError) {
        // If JSON parsing fails, check if it's a raw HEX file (e.g., from a previous export)
        const lines = content.split('\n').map(line => line.trim()).filter(line => line);
        if (lines.length > 0 && lines[0].toUpperCase().startsWith('5A A5')) {
          const newInstructions: InstructionStep[] = [];
          for (let i = 0; i < lines.length; i++) {
            const hex = lines[i];
            if (hex.toUpperCase().startsWith('5A A5')) {
              newInstructions.push({
                id: crypto.randomUUID(),
                IsSelected: true,
                Name: 'move',
                Loop: 1,
                Parms: [],
                HexActionList: [
                  {
                    Hex: hex,
                    Delay: 0,
                    Description: '导入的 HEX 指令',
                    IsSelected: true,
                  }
                ],
                Description: '导入的指令',
              });
            }
          }
          if (newInstructions.length > 0) {
            const newSetId = crypto.randomUUID();
            setInstructionSets(prev => [...prev, { id: newSetId, name: `导入指令集 ${prev.length + 1}`, instructions: newInstructions }]);
            setActiveSetId(newSetId);
            alert(`成功导入 ${newInstructions.length} 条 HEX 指令到新指令集！`);
            return;
          }
        }
        // If it's neither valid JSON nor valid raw HEX, throw the original error
        throw jsonError;
      }

      if (Array.isArray(parsed)) {
        // Add basic validation to ensure it looks like InstructionStep[]
        const isValid = parsed.every(item => item.Name);
        if (isValid) {
          // Generate IDs for any instructions that might be missing them (e.g. from older exports)
          const instructionsWithIds = parsed.map(item => ({
            ...item,
            id: item.id || crypto.randomUUID()
          }));
          const newSetId = crypto.randomUUID();
          setInstructionSets(prev => [...prev, { id: newSetId, name: `导入指令集 ${prev.length + 1}`, instructions: instructionsWithIds }]);
          setActiveSetId(newSetId);
          alert(`${type.toUpperCase()} 文件导入成功！`);
        } else {
          alert(`${type.toUpperCase()} 文件格式不正确，缺少必要的字段 (Name)。`);
        }
      } else {
        alert(`${type.toUpperCase()} 文件格式不正确，期望一个数组。`);
      }
    } catch (error) {
      console.error('Import error:', error);
      alert('导入失败，文件格式可能已损坏或不是有效的 JSON 格式。');
    }
  };

  const handleMoveUp = (index: number) => {
    if (index === 0) return;
    updateActiveInstructions((prev) => {
      const newInst = [...prev];
      [newInst[index - 1], newInst[index]] = [newInst[index], newInst[index - 1]];
      return newInst;
    });
  };

  const handleMoveDown = (index: number) => {
    if (index === activeInstructions.length - 1) return;
    updateActiveInstructions((prev) => {
      const newInst = [...prev];
      [newInst[index], newInst[index + 1]] = [newInst[index + 1], newInst[index]];
      return newInst;
    });
  };

  const downloadFile = (content: string, filename: string) => {
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleExportJson = () => {
    setExportType('json');
    setExportFilename('motor_instructions');
    setSelectedSetsForExport(instructionSets.map(s => s.id));
    setShowExportModal(true);
  };

  const handleExportHex = () => {
    setExportType('hex');
    setExportFilename('motor_instructions');
    setSelectedSetsForExport(instructionSets.map(s => s.id));
    setShowExportModal(true);
  };

  const confirmExport = () => {
    if (!exportFilename.trim() || selectedSetsForExport.length === 0) return;
    const ext = exportType === 'json' ? '.json' : '.hex';
    const finalName = exportFilename.endsWith(ext) ? exportFilename : `${exportFilename}${ext}`;
    
    // Merge instructions from selected sets
    const mergedInstructions = instructionSets
      .filter(set => selectedSetsForExport.includes(set.id))
      .flatMap(set => set.instructions);
    
    const contentToExport = JSON.stringify(mergedInstructions, null, 4);
    
    downloadFile(contentToExport, finalName);
    setShowExportModal(false);
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col font-sans text-gray-900">
      <header className="bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between sticky top-0 z-10">
        <div className="flex items-center gap-3">
          <div className="bg-indigo-600 p-2 rounded-lg">
            <Activity className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-gray-900 tracking-tight">智能设备指令编排平台</h1>
            <p className="text-xs text-gray-500">7轴电机控制系统 - AI辅助生成</p>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <div className="text-sm text-gray-600 bg-gray-100 px-3 py-1.5 rounded-full font-medium">
            当前模块指令数: <span className="text-indigo-600 font-bold">{activeInstructions.length}</span>
          </div>
        </div>
      </header>

      <main className="flex-1 p-4 md:p-6 grid grid-cols-12 gap-4 md:gap-6 h-auto lg:h-[calc(100vh-80px)]">
        {/* Left Panel: AI Assistant / Visual Builder */}
        <div ref={leftPanelRef} className="col-span-12 lg:col-span-3 h-[600px] lg:h-full flex flex-col gap-4">
          <div className="flex bg-white rounded-xl shadow-sm border border-gray-100 p-1">
            <button
              onClick={() => setActiveTab('visual')}
              className={`flex-1 flex items-center justify-center gap-2 py-2 text-sm font-medium rounded-lg transition-colors ${
                activeTab === 'visual' ? 'bg-emerald-50 text-emerald-700 shadow-sm' : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50'
              }`}
            >
              <Settings2 className="w-4 h-4" />
              图形化编排
            </button>
            <button
              onClick={() => setActiveTab('ai')}
              className={`flex-1 flex items-center justify-center gap-2 py-2 text-sm font-medium rounded-lg transition-colors ${
                activeTab === 'ai' ? 'bg-indigo-50 text-indigo-700 shadow-sm' : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50'
              }`}
            >
              <Bot className="w-4 h-4" />
              AI 助手
            </button>
          </div>
          
          <div className="flex-1 overflow-hidden">
            {activeTab === 'visual' ? (
              <VisualBuilder 
                onAddInstruction={handleAddSingleInstruction} 
                motors={motors} 
                editingInstruction={activeInstructions.find(i => i.id === editingInstructionId)}
                onUpdateInstruction={handleUpdateFromVisual}
                onCancelEdit={handleCancelEdit}
              />
            ) : (
              <ChatAssistant onAddInstructions={handleAddInstructions} motors={motors} />
            )}
          </div>
        </div>

        {/* Middle Panel: Instruction Sequence */}
        <div className="col-span-12 lg:col-span-6 h-[600px] lg:h-full">
          <InstructionList
            instructionSets={instructionSets}
            activeSetId={activeSetId}
            onSetActiveSet={setActiveSetId}
            onAddSet={handleAddSet}
            onRenameSet={handleRenameSet}
            onDeleteSet={handleDeleteSet}
            instructions={activeInstructions}
            onDelete={handleDeleteInstruction}
            onUpdate={handleUpdateInstruction}
            onExportJson={handleExportJson}
            onExportHex={handleExportHex}
            onImport={handleImport}
            onMoveUp={handleMoveUp}
            onMoveDown={handleMoveDown}
            onEdit={handleEditInstruction}
            editingId={editingInstructionId}
          />
        </div>

        {/* Right Panel: Motor Status */}
        <div className="col-span-12 lg:col-span-3 h-[400px] lg:h-full">
          <MotorStatus motors={motors} onUpdateMotor={handleUpdateMotor} />
        </div>
      </main>

      {/* Export Modal */}
      {showExportModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center">
              <h3 className="text-lg font-semibold text-gray-900">
                导出 {exportType.toUpperCase()} 文件
              </h3>
              <button 
                onClick={() => setShowExportModal(false)}
                className="text-gray-400 hover:text-gray-600 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                选择要导出的指令集
              </label>
              <div className="max-h-40 overflow-y-auto border border-gray-200 rounded-lg p-2 space-y-2 mb-4 bg-gray-50">
                {instructionSets.map(set => (
                  <label key={set.id} className="flex items-center gap-2 p-1 hover:bg-gray-100 rounded cursor-pointer">
                    <input
                      type="checkbox"
                      checked={selectedSetsForExport.includes(set.id)}
                      onChange={(e) => {
                        if (e.target.checked) {
                          setSelectedSetsForExport(prev => [...prev, set.id]);
                        } else {
                          setSelectedSetsForExport(prev => prev.filter(id => id !== set.id));
                        }
                      }}
                      className="rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
                    />
                    <span className="text-sm text-gray-700">{set.name} <span className="text-gray-400">({set.instructions.length} 条)</span></span>
                  </label>
                ))}
              </div>

              <label className="block text-sm font-medium text-gray-700 mb-2">
                文件名
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={exportFilename}
                  onChange={(e) => setExportFilename(e.target.value)}
                  className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  placeholder="输入文件名"
                  autoFocus
                />
                <span className="text-gray-500 font-mono bg-gray-100 px-2 py-2 rounded-lg border border-gray-200">
                  .{exportType}
                </span>
              </div>
            </div>
            <div className="px-6 py-4 bg-gray-50 flex justify-end gap-3 border-t border-gray-100">
              <button
                onClick={() => setShowExportModal(false)}
                className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
              >
                取消
              </button>
              <button
                onClick={confirmExport}
                disabled={!exportFilename.trim()}
                className="px-4 py-2 text-sm font-medium text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                确认导出
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
