import { InstructionStep, InstructionSet } from '../types';
import { Trash2, Edit2, Play, ArrowUp, ArrowDown, CheckCircle2, Circle, FileJson, FileCode, Upload, Plus, X } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useRef, useState } from 'react';

interface Props {
  instructionSets: InstructionSet[];
  activeSetId: string;
  onSetActiveSet: (id: string) => void;
  onAddSet: () => void;
  onRenameSet: (id: string, name: string) => void;
  onDeleteSet: (id: string) => void;
  instructions: InstructionStep[];
  onDelete: (id: string) => void;
  onUpdate: (id: string, updated: InstructionStep) => void;
  onExportJson: () => void;
  onExportHex: () => void;
  onImport: (content: string, type: 'json' | 'hex') => void;
  onMoveUp: (index: number) => void;
  onMoveDown: (index: number) => void;
  onEdit: (id: string) => void;
  editingId?: string | null;
}

export default function InstructionList({ 
  instructionSets, activeSetId, onSetActiveSet, onAddSet, onRenameSet, onDeleteSet,
  instructions, onDelete, onUpdate, onExportJson, onExportHex, onImport, onMoveUp, onMoveDown, onEdit, editingId 
}: Props) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [editingSetId, setEditingSetId] = useState<string | null>(null);
  const [editingSetName, setEditingSetName] = useState('');
  const [setToDelete, setSetToDelete] = useState<string | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      if (content) {
        const type = file.name.endsWith('.json') ? 'json' : 'hex';
        onImport(content, type);
      }
      // Reset input so the same file can be selected again
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    };
    reader.readAsText(file);
  };

  const triggerImport = () => {
    fileInputRef.current?.click();
  };

  // Calculate loop depths for visual indentation and grouping
  const itemDepths: { depth: number, isLoopNode: boolean }[] = [];
  let currentDepth = 0;
  instructions.forEach(step => {
    if (step.Name === 'loopend') {
      currentDepth = Math.max(0, currentDepth - 1);
      itemDepths.push({ depth: currentDepth, isLoopNode: true });
    } else if (step.Name === 'loopstart') {
      itemDepths.push({ depth: currentDepth, isLoopNode: true });
      currentDepth++;
    } else {
      itemDepths.push({ depth: currentDepth, isLoopNode: false });
    }
  });

  const getBgClass = (step: InstructionStep, depthInfo: { depth: number, isLoopNode: boolean }, isEditing: boolean) => {
    if (isEditing) return 'bg-indigo-50 shadow-sm ring-1 ring-indigo-400 border-indigo-400';
    
    const inLoop = depthInfo.depth > 0 || depthInfo.isLoopNode;
    
    if (inLoop) {
      if (step.IsSelected) return 'bg-amber-100/80 border-amber-300';
      return 'bg-amber-50/80 border-amber-200';
    }
    
    if (step.IsSelected) return 'bg-indigo-50/30 border-indigo-200';
    return 'bg-white border-gray-200';
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-100 flex flex-col h-full overflow-hidden">
      <div className="p-4 border-b border-gray-100 flex justify-between items-center bg-gray-50/50">
        <h2 className="text-lg font-semibold text-gray-800 flex items-center gap-2">
          <Play className="w-5 h-5 text-indigo-600" />
          运行指令序列
        </h2>
        <div className="flex gap-2">
          <input 
            type="file" 
            ref={fileInputRef} 
            onChange={handleFileChange} 
            accept=".json,.hex" 
            className="hidden" 
          />
          <button
            onClick={triggerImport}
            className="flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 rounded-lg transition-colors border border-gray-200 shadow-sm"
            title="导入 JSON 或 HEX 文件"
          >
            <Upload className="w-4 h-4" />
            导入
          </button>
          <div className="w-px h-8 bg-gray-200 mx-1"></div>
          <button
            onClick={onExportJson}
            className="flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded-lg transition-colors border border-indigo-200"
          >
            <FileJson className="w-4 h-4" />
            导出 JSON
          </button>
          <button
            onClick={onExportHex}
            className="flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors shadow-sm"
          >
            <FileCode className="w-4 h-4" />
            导出 HEX
          </button>
        </div>
      </div>

      {/* Module Tabs */}
      <div className="flex items-center gap-2 p-2 bg-gray-50 border-b border-gray-100 overflow-x-auto">
        {instructionSets.map(set => (
          <div
            key={set.id}
            onClick={() => onSetActiveSet(set.id)}
            className={`group flex items-center gap-2 px-3 py-1.5 rounded-md cursor-pointer whitespace-nowrap text-sm font-medium transition-colors ${
              activeSetId === set.id
                ? 'bg-white text-indigo-700 shadow-sm border border-gray-200'
                : 'text-gray-600 hover:bg-gray-200'
            }`}
          >
            {editingSetId === set.id ? (
              <input
                autoFocus
                value={editingSetName}
                onChange={e => setEditingSetName(e.target.value)}
                onBlur={() => {
                  onRenameSet(set.id, editingSetName || set.name);
                  setEditingSetId(null);
                }}
                onKeyDown={e => {
                  if (e.key === 'Enter') {
                    onRenameSet(set.id, editingSetName || set.name);
                    setEditingSetId(null);
                  }
                }}
                className="px-1 py-0.5 border border-indigo-300 rounded text-sm w-24 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            ) : (
              <span onDoubleClick={() => { setEditingSetId(set.id); setEditingSetName(set.name); }}>
                {set.name}
              </span>
            )}

            {activeSetId === set.id && editingSetId !== set.id && (
              <div className="flex items-center gap-1 ml-1">
                <button
                  onClick={(e) => { e.stopPropagation(); setEditingSetId(set.id); setEditingSetName(set.name); }}
                  className="p-0.5 text-gray-400 hover:text-indigo-600 rounded transition-colors"
                  title="重命名"
                >
                  <Edit2 className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={(e) => { 
                    e.stopPropagation(); 
                    setSetToDelete(set.id); 
                  }}
                  className="p-0.5 text-gray-400 hover:text-red-600 rounded transition-colors"
                  title="删除"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>
        ))}
        <button
          onClick={onAddSet}
          className="p-1.5 text-gray-500 hover:text-indigo-600 hover:bg-gray-200 rounded-md transition-colors flex-shrink-0 ml-1"
          title="新建指令集"
        >
          <Plus className="w-4 h-4" />
        </button>
      </div>
      
      <div className="flex-1 overflow-y-auto p-4">
        <div className="space-y-3">
          <AnimatePresence>
            {instructions.map((step, index) => {
              const depthInfo = itemDepths[index] || { depth: 0, isLoopNode: false };
              const isEditing = step.id === editingId;
              const inLoop = depthInfo.depth > 0 || depthInfo.isLoopNode;
              const marginLeft = inLoop && !depthInfo.isLoopNode ? `${depthInfo.depth * 1.5}rem` : `${depthInfo.depth * 1.5}rem`;

              return (
                <motion.div
                  key={step.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  style={{ marginLeft }}
                  className={`group flex items-start gap-3 p-3 rounded-lg border transition-all ${getBgClass(step, depthInfo, isEditing)}`}
                >
                  <div className="mt-1 flex flex-col gap-1 text-gray-300">
                  <button 
                    onClick={() => onMoveUp(index)}
                    disabled={index === 0}
                    className="hover:text-indigo-600 disabled:opacity-30 disabled:hover:text-gray-300"
                  >
                    <ArrowUp className="w-4 h-4" />
                  </button>
                  <button 
                    onClick={() => onMoveDown(index)}
                    disabled={index === instructions.length - 1}
                    className="hover:text-indigo-600 disabled:opacity-30 disabled:hover:text-gray-300"
                  >
                    <ArrowDown className="w-4 h-4" />
                  </button>
                </div>
                
                <button 
                  onClick={() => onUpdate(step.id, { ...step, IsSelected: !step.IsSelected })}
                  className="mt-1 flex-shrink-0"
                >
                  {step.IsSelected ? (
                    <CheckCircle2 className="w-5 h-5 text-indigo-600" />
                  ) : (
                    <Circle className="w-5 h-5 text-gray-300" />
                  )}
                </button>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between mb-1">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-mono px-2 py-0.5 bg-gray-100 text-gray-600 rounded">
                        {index + 1}
                      </span>
                      <span className="font-medium text-sm text-gray-900">
                        {step.Name === 'loopstart' ? '循环开始' : step.Name === 'loopend' ? '循环结束' : '移动'}
                      </span>
                      {(step.Name === 'loopstart' || step.Name === 'loopend') && (
                        <span className="text-xs px-2 py-0.5 bg-amber-100 text-amber-700 rounded-full font-medium">
                          循环 {step.Loop} 次
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button 
                        onClick={() => onEdit(step.id)}
                        className="p-1 text-gray-400 hover:text-indigo-600 rounded"
                        title="编辑指令"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button 
                        onClick={() => onDelete(step.id)}
                        className="p-1 text-gray-400 hover:text-red-600 rounded"
                        title="删除指令"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                  
                  <p className="text-sm text-gray-600 mb-2">{step.Description || '无描述'}</p>
                  
                  {step.HexActionList && step.HexActionList.length > 0 && (
                    <div className="space-y-1.5 mt-2">
                      {step.HexActionList.map((action, idx) => (
                        <div key={idx} className={`flex items-center gap-2 text-xs font-mono p-2 rounded border ${inLoop ? 'bg-amber-100/50 border-amber-200/50' : 'bg-gray-50 border-gray-100'}`}>
                          <span className="text-gray-400 w-4">{idx + 1}.</span>
                          <span className="text-indigo-600 flex-1 truncate" title={action.Hex}>{action.Hex}</span>
                          {action.Delay > 0 && (
                            <span className="text-gray-500">延时: {action.Delay}ms</span>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </motion.div>
            );
            })}
          </AnimatePresence>
          {instructions.length === 0 && (
            <div className="text-center py-12 text-gray-500">
              <p>暂无指令，请在左侧通过 AI 助手生成或手动添加。</p>
            </div>
          )}
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      {setToDelete && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center">
              <h3 className="text-lg font-semibold text-red-600 flex items-center gap-2">
                <Trash2 className="w-5 h-5" />
                删除确认
              </h3>
              <button 
                onClick={() => setSetToDelete(null)}
                className="text-gray-400 hover:text-gray-600 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6">
              <p className="text-gray-700">
                确定要删除这个指令集吗？<br/>
                <span className="text-red-500 font-medium text-sm mt-2 block">注意：删除后将无法恢复，请谨慎操作。</span>
              </p>
            </div>
            <div className="px-6 py-4 bg-gray-50 flex justify-end gap-3 border-t border-gray-100">
              <button
                onClick={() => setSetToDelete(null)}
                className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
              >
                取消
              </button>
              <button
                onClick={() => {
                  onDeleteSet(setToDelete);
                  setSetToDelete(null);
                }}
                className="px-4 py-2 text-sm font-medium text-white bg-red-600 rounded-lg hover:bg-red-700 transition-colors"
              >
                确认删除
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
