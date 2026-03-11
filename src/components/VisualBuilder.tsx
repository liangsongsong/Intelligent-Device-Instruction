import { useState, useEffect } from 'react';
import { InstructionStep, MotorInfo } from '../types';
import { generateHexCommand } from '../services/aiService';
import { v4 as uuidv4 } from 'uuid';
import { Plus, Settings2, ChevronDown, ChevronUp, MapPin, Zap, Save, Trash2 } from 'lucide-react';

interface Props {
  onAddInstruction: (instruction: InstructionStep) => void;
  motors: MotorInfo[];
  editingInstruction?: InstructionStep | null;
  onUpdateInstruction?: (id: string, instruction: InstructionStep) => void;
  onCancelEdit?: () => void;
}

const parseHexCommand = (hex: string) => {
  const parts = hex.trim().split(' ').filter(p => p);
  if (parts.length < 15) return null;
  if (parts[0] !== '5A' || parts[1] !== 'A5') return null;
  
  const motorId = parseInt(parts[2], 16);
  const command = parseInt(parts[3], 16);
  const triggerMode = parseInt(parts[4], 16);
  const speed = parseInt(parts[5], 16);
  
  const dist = (parseInt(parts[6], 16) << 24) |
               (parseInt(parts[7], 16) << 16) |
               (parseInt(parts[8], 16) << 8) |
               parseInt(parts[9], 16);
               
  return { motorId, command, triggerMode, speed, distance: dist >>> 0 };
};

export default function VisualBuilder({ onAddInstruction, motors, editingInstruction, onUpdateInstruction, onCancelEdit }: Props) {
  const [stepType, setStepType] = useState<'move' | 'loopstart' | 'loopend'>('move');
  const [motorId, setMotorId] = useState<number>(1);
  const [editingActionIndex, setEditingActionIndex] = useState<number>(0);
  
  // Motor Move State
  const [selectedPresetName, setSelectedPresetName] = useState<string>('原点');
  const [command, setCommand] = useState<number>(1); // 1: Abs, 2: Rel Fwd, 3: Rel Bwd, 4: Stop
  const [distance, setDistance] = useState<number>(0); // in mm
  const [speed, setSpeed] = useState<number>(10);
  const [delay, setDelay] = useState<number>(0);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [isCustomMode, setIsCustomMode] = useState(false);

  // Loop State
  const [loopCount, setLoopCount] = useState<number>(5);

  const currentMotor = motors.find(m => m.id === motorId);

  // Reset action index when editing instruction changes
  useEffect(() => {
    setEditingActionIndex(0);
  }, [editingInstruction?.id]);

  // When motors prop changes, update current distance if a preset is selected
  useEffect(() => {
    if (!isCustomMode && currentMotor && !editingInstruction) {
      const preset = currentMotor.positions.find(p => p.name === selectedPresetName);
      if (preset) {
        setDistance(preset.distance);
      }
    }
  }, [motors, currentMotor, isCustomMode, selectedPresetName, editingInstruction]);

  // Populate state when editing an instruction
  useEffect(() => {
    if (editingInstruction) {
      if (editingInstruction.Name === 'loopstart' || editingInstruction.Name === 'loopend') {
        setStepType(editingInstruction.Name as 'loopstart' | 'loopend');
        setLoopCount(editingInstruction.Loop);
      } else if (editingInstruction.Name === 'move' && editingInstruction.HexActionList.length > 0) {
        setStepType('move');
        
        const validIndex = Math.min(editingActionIndex, editingInstruction.HexActionList.length - 1);
        if (validIndex !== editingActionIndex) {
          setEditingActionIndex(validIndex);
          return;
        }

        const action = editingInstruction.HexActionList[validIndex];
        setDelay(action.Delay || 0);
        
        const parsed = parseHexCommand(action.Hex);
        if (parsed) {
          setMotorId(parsed.motorId);
          setCommand(parsed.command);
          setSpeed(parsed.speed);
          
          const distMm = parsed.distance / 1000;
          setDistance(distMm);
          
          const motor = motors.find(m => m.id === parsed.motorId);
          if (motor && parsed.command === 1) {
            const preset = motor.positions.find(p => p.distance === distMm);
            if (preset) {
              setSelectedPresetName(preset.name);
              setIsCustomMode(false);
            } else {
              setIsCustomMode(true);
            }
          } else {
            setIsCustomMode(true);
          }
        }
      }
    }
  }, [editingInstruction, motors, editingActionIndex]);

  const handleMotorSelect = (id: number) => {
    setMotorId(id);
    const motor = motors.find(m => m.id === id);
    if (motor && motor.positions.length > 0) {
      handlePresetSelect(motor.positions[0].name, motor.positions[0].distance);
    }
  };

  const handlePresetSelect = (name: string, dist: number) => {
    setSelectedPresetName(name);
    setDistance(dist);
    setCommand(1); // Presets are always absolute moves
    setIsCustomMode(false);
  };

  const handleAddAction = () => {
    if (!editingInstruction || !onUpdateInstruction) return;
    
    // Create a default action (e.g., motor 1 stop)
    const hex = generateHexCommand(1, 4, 0, 10, 0);
    const newAction = {
      Hex: hex,
      Delay: 0,
      Description: `电机1 停止`,
      IsSelected: true,
    };
    
    const updatedInstruction = {
      ...editingInstruction,
      HexActionList: [...editingInstruction.HexActionList, newAction]
    };
    
    onUpdateInstruction(editingInstruction.id, updatedInstruction);
    setEditingActionIndex(editingInstruction.HexActionList.length);
  };

  const handleDeleteAction = (idx: number) => {
    if (!editingInstruction || !onUpdateInstruction || editingInstruction.HexActionList.length <= 1) return;
    
    const newList = [...editingInstruction.HexActionList];
    newList.splice(idx, 1);
    
    const updatedInstruction = {
      ...editingInstruction,
      HexActionList: newList
    };
    
    onUpdateInstruction(editingInstruction.id, updatedInstruction);
    if (editingActionIndex >= newList.length) {
      setEditingActionIndex(Math.max(0, newList.length - 1));
    }
  };

  const handleAdd = () => {
    const isSelected = editingInstruction ? editingInstruction.IsSelected : true;
    const id = editingInstruction ? editingInstruction.id : uuidv4();

    let newInstruction: InstructionStep;

    if (stepType === 'loopstart') {
      newInstruction = {
        id,
        IsSelected: isSelected,
        Name: 'loopstart',
        Loop: loopCount,
        Parms: [],
        HexActionList: [],
        Description: `循环开始 (${loopCount}次)`,
      };
    } else if (stepType === 'loopend') {
      newInstruction = {
        id,
        IsSelected: isSelected,
        Name: 'loopend',
        Loop: loopCount,
        Parms: [],
        HexActionList: [],
        Description: `循环结束`,
      };
    } else {
      const distUm = Math.round(distance * 1000);
      const hex = generateHexCommand(motorId, command, 0, speed, distUm);
      const motorName = currentMotor?.name || `电机${motorId}`;
      
      let actionDesc = '';
      if (command === 4) actionDesc = '停止';
      else if (command === 2) actionDesc = `前进 ${distance}mm`;
      else if (command === 3) actionDesc = `后退 ${distance}mm`;
      else actionDesc = isCustomMode ? `移动至 ${distance}mm` : `移动至 [${selectedPresetName}]`;

      const newAction = {
        Hex: hex,
        Delay: delay,
        Description: `${motorName} ${actionDesc}`,
        IsSelected: true,
      };

      let newHexActionList = [newAction];
      
      if (editingInstruction && editingInstruction.HexActionList.length > 0) {
        newHexActionList = [...editingInstruction.HexActionList];
        newHexActionList[editingActionIndex] = newAction;
      }

      newInstruction = {
        id,
        IsSelected: isSelected,
        Name: 'move',
        Loop: 1,
        Parms: [],
        HexActionList: newHexActionList,
        Description: editingInstruction ? editingInstruction.Description : `${motorId}号电机`,
      };
    }

    if (editingInstruction && onUpdateInstruction) {
      onUpdateInstruction(id, newInstruction);
    } else {
      onAddInstruction(newInstruction);
    }
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-100 flex flex-col h-full overflow-hidden">
      <div className={`p-4 border-b border-gray-100 flex items-center gap-2 ${editingInstruction ? 'bg-indigo-50/50' : 'bg-emerald-50/50'}`}>
        <Settings2 className={`w-5 h-5 ${editingInstruction ? 'text-indigo-600' : 'text-emerald-600'}`} />
        <h2 className="text-lg font-semibold text-gray-800">
          {editingInstruction ? '编辑指令' : '快捷指令编排'}
        </h2>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-6">
        {/* Step Type Selection */}
        <div className="flex bg-gray-100 p-1 rounded-lg">
          <button
            onClick={() => setStepType('move')}
            className={`flex-1 py-1.5 text-sm font-medium rounded-md transition-colors ${stepType === 'move' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
          >
            电机运动
          </button>
          <button
            onClick={() => setStepType('loopstart')}
            className={`flex-1 py-1.5 text-sm font-medium rounded-md transition-colors ${stepType === 'loopstart' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
          >
            循环开始
          </button>
          <button
            onClick={() => setStepType('loopend')}
            className={`flex-1 py-1.5 text-sm font-medium rounded-md transition-colors ${stepType === 'loopend' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
          >
            循环结束
          </button>
        </div>

        {stepType === 'move' && (
          <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2">
            {/* Action Selector for Multi-action steps */}
            {editingInstruction && editingInstruction.Name === 'move' && (
              <div className="p-3 bg-indigo-50/50 rounded-lg border border-indigo-100">
                <div className="flex items-center justify-between mb-2">
                  <label className="block text-xs font-medium text-indigo-700">
                    该指令包含的动作：
                  </label>
                  <button
                    onClick={handleAddAction}
                    className="text-xs flex items-center gap-1 text-indigo-600 hover:text-indigo-800 font-medium bg-white px-2 py-1 rounded border border-indigo-200 shadow-sm"
                  >
                    <Plus className="w-3 h-3" /> 添加新动作
                  </button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {editingInstruction.HexActionList.map((_, idx) => (
                    <div key={idx} className="flex items-center shadow-sm rounded-md">
                      <button
                        onClick={() => setEditingActionIndex(idx)}
                        className={`px-3 py-1.5 text-xs font-medium rounded-l-md transition-colors ${
                          editingActionIndex === idx
                            ? 'bg-indigo-600 text-white'
                            : 'bg-white text-indigo-600 border-y border-l border-indigo-200 hover:bg-indigo-50'
                        }`}
                      >
                        动作 {idx + 1}
                      </button>
                      {editingInstruction.HexActionList.length > 1 && (
                        <button
                          onClick={() => handleDeleteAction(idx)}
                          className={`px-2 py-1.5 text-xs font-medium rounded-r-md border-y border-r transition-colors ${
                            editingActionIndex === idx
                              ? 'bg-indigo-700 border-indigo-700 text-white hover:bg-red-500 hover:border-red-500'
                              : 'bg-gray-50 border-indigo-200 text-gray-500 hover:bg-red-50 hover:text-red-600 hover:border-red-200'
                          }`}
                          title="删除此动作"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Motor Selection */}
            <div>
              <label className="flex items-center gap-1.5 text-sm font-semibold text-gray-800 mb-3">
                <Zap className={`w-4 h-4 ${editingInstruction ? 'text-indigo-600' : 'text-emerald-600'}`} />
                1. 选择目标电机
              </label>
              <div className="grid grid-cols-2 gap-2">
                {motors.map(m => (
                  <button
                    key={m.id}
                    onClick={() => handleMotorSelect(m.id)}
                    className={`p-2 text-left rounded-lg border transition-all ${
                      motorId === m.id 
                        ? (editingInstruction ? 'border-indigo-500 bg-indigo-50 ring-1 ring-indigo-500' : 'border-emerald-500 bg-emerald-50 ring-1 ring-emerald-500')
                        : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50'
                    }`}
                  >
                    <div className="font-medium text-sm text-gray-900">{m.id}号: {m.name}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* Position Selection */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <label className="flex items-center gap-1.5 text-sm font-semibold text-gray-800">
                  <MapPin className={`w-4 h-4 ${editingInstruction ? 'text-indigo-600' : 'text-emerald-600'}`} />
                  2. 选择目标位置
                </label>
                <button 
                  onClick={() => setIsCustomMode(!isCustomMode)}
                  className={`text-xs font-medium ${editingInstruction ? 'text-indigo-600 hover:text-indigo-700' : 'text-emerald-600 hover:text-emerald-700'}`}
                >
                  {isCustomMode ? '返回预设位置' : '手动输入参数'}
                </button>
              </div>

              {!isCustomMode ? (
                <div className="grid grid-cols-3 gap-2">
                  {currentMotor?.positions.map((pos, idx) => {
                    const isSelected = selectedPresetName === pos.name && command === 1;
                    return (
                      <button
                        key={idx}
                        onClick={() => handlePresetSelect(pos.name, pos.distance)}
                        className={`py-2 px-1 text-xs rounded-lg border transition-all flex flex-col items-center justify-center gap-1 ${
                          isSelected 
                            ? 'bg-indigo-50 border-indigo-500 text-indigo-700 font-medium ring-1 ring-indigo-500' 
                            : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50 hover:border-indigo-200'
                        }`}
                      >
                        <span>{pos.name}</span>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="space-y-3 p-3 bg-gray-50 rounded-lg border border-gray-200">
                  <div>
                    <label className="block text-xs font-medium text-gray-500 mb-1">运动模式</label>
                    <select 
                      value={command} 
                      onChange={(e) => setCommand(Number(e.target.value))}
                      className="w-full p-2 text-sm bg-white border border-gray-200 rounded-md focus:outline-none focus:ring-1 focus:ring-emerald-500"
                    >
                      <option value={1}>绝对位置运动</option>
                      <option value={2}>相对位置运动 (前进)</option>
                      <option value={3}>相对位置运动 (后退)</option>
                      <option value={4}>停止</option>
                    </select>
                  </div>
                  {command !== 4 && (
                    <div>
                      <div className="flex justify-between items-center mb-1">
                        <label className="block text-xs font-medium text-gray-500">距离 (mm)</label>
                        {motorId === 4 && <span className="text-xs text-emerald-600 font-medium">{distance.toFixed(1)} mm</span>}
                      </div>
                      <div className="flex items-center gap-3">
                        {motorId === 4 && (
                          <input 
                            type="range" 
                            min="0" 
                            max="45" 
                            step="0.1" 
                            value={distance} 
                            onChange={(e) => setDistance(Number(e.target.value))}
                            className="flex-1 h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-emerald-600"
                          />
                        )}
                        <input 
                          type="number" 
                          step={motorId === 4 ? "0.1" : "1"}
                          value={distance} 
                          onChange={(e) => setDistance(Number(e.target.value))}
                          className={`${motorId === 4 ? 'w-24' : 'w-full'} p-2 text-sm bg-white border border-gray-200 rounded-md focus:outline-none focus:ring-1 focus:ring-emerald-500`}
                        />
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Advanced Settings */}
            <div className="pt-2 border-t border-gray-100">
              <button 
                onClick={() => setShowAdvanced(!showAdvanced)}
                className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700 font-medium w-full"
              >
                {showAdvanced ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                高级设置 (速度/延时)
              </button>
              
              {showAdvanced && (
                <div className="grid grid-cols-2 gap-3 mt-3">
                  <div>
                    <label className="block text-xs font-medium text-gray-500 mb-1">速度 (5-200)</label>
                    <input 
                      type="number" 
                      min={5} max={200}
                      value={speed} 
                      onChange={(e) => setSpeed(Number(e.target.value))}
                      className="w-full p-2 text-sm bg-gray-50 border border-gray-200 rounded-md focus:outline-none focus:ring-1 focus:ring-emerald-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-500 mb-1">执行后延时 (ms)</label>
                    <input 
                      type="number" 
                      min={0}
                      value={delay} 
                      onChange={(e) => setDelay(Number(e.target.value))}
                      className="w-full p-2 text-sm bg-gray-50 border border-gray-200 rounded-md focus:outline-none focus:ring-1 focus:ring-emerald-500"
                    />
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {(stepType === 'loopstart' || stepType === 'loopend') && (
          <div className="space-y-4 animate-in fade-in slide-in-from-bottom-2">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">循环次数</label>
              <input 
                type="number" 
                min={1}
                value={loopCount} 
                onChange={(e) => setLoopCount(Number(e.target.value))}
                className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
            <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg text-sm text-amber-700">
              提示：请确保“循环开始”和“循环结束”成对出现，且循环次数一致。
            </div>
          </div>
        )}

        <div className="pt-4 flex gap-3">
          {editingInstruction ? (
            <>
              <button
                onClick={onCancelEdit}
                className="flex-1 py-3 bg-white border border-gray-200 text-gray-700 hover:bg-gray-50 rounded-xl font-medium transition-colors shadow-sm"
              >
                取消修改
              </button>
              <button
                onClick={handleAdd}
                className="flex-1 flex items-center justify-center gap-2 py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-medium transition-colors shadow-sm"
              >
                <Save className="w-5 h-5" />
                保存修改
              </button>
            </>
          ) : (
            <button
              onClick={handleAdd}
              className="w-full flex items-center justify-center gap-2 py-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-medium transition-colors shadow-sm"
            >
              <Plus className="w-5 h-5" />
              添加至指令序列
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
