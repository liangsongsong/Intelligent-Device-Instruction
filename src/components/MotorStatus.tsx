import { useState } from 'react';
import { MotorInfo } from '../types';
import { Edit2, Save, X } from 'lucide-react';

interface Props {
  motors: MotorInfo[];
  onUpdateMotor: (motor: MotorInfo) => void;
}

export default function MotorStatus({ motors, onUpdateMotor }: Props) {
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editForm, setEditForm] = useState<MotorInfo | null>(null);

  const handleEditClick = (motor: MotorInfo) => {
    setEditingId(motor.id);
    setEditForm(JSON.parse(JSON.stringify(motor)));
  };

  const handleSave = () => {
    if (editForm) {
      onUpdateMotor(editForm);
    }
    setEditingId(null);
    setEditForm(null);
  };

  const handleCancel = () => {
    setEditingId(null);
    setEditForm(null);
  };

  const handlePosChange = (idx: number, val: string) => {
    if (!editForm) return;
    const newPositions = [...editForm.positions];
    newPositions[idx].distance = Number(val);
    setEditForm({ ...editForm, positions: newPositions });
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4 h-full flex flex-col">
      <h2 className="text-lg font-semibold text-gray-800 mb-4 flex-shrink-0">电机状态与配置</h2>
      <div className="space-y-4 overflow-y-auto flex-1 pr-2">
        {motors.map((motor) => {
          const isEditing = editingId === motor.id;
          const currentMotor = isEditing && editForm ? editForm : motor;

          return (
            <div key={motor.id} className="p-3 bg-gray-50 rounded-lg border border-gray-200">
              <div className="flex justify-between items-center mb-2">
                <span className="font-medium text-gray-800">电机 {motor.id}: {motor.name}</span>
                <div className="flex items-center gap-2">
                  {isEditing ? (
                    <>
                      <button onClick={handleSave} className="p-1 text-emerald-600 hover:bg-emerald-100 rounded transition-colors" title="保存">
                        <Save className="w-4 h-4" />
                      </button>
                      <button onClick={handleCancel} className="p-1 text-red-600 hover:bg-red-100 rounded transition-colors" title="取消">
                        <X className="w-4 h-4" />
                      </button>
                    </>
                  ) : (
                    <button onClick={() => handleEditClick(motor)} className="p-1 text-gray-500 hover:text-indigo-600 hover:bg-indigo-50 rounded transition-colors" title="编辑预设位置">
                      <Edit2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
              <p className="text-xs text-gray-500 mb-3">{motor.description}</p>
              
              {isEditing ? (
                <div className="space-y-2">
                  {currentMotor.positions.map((pos, idx) => (
                    <div key={idx} className="flex flex-col gap-1.5 bg-white p-2 rounded border border-gray-200">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-gray-700 font-medium">{pos.name}</span>
                        <div className="flex items-center gap-1">
                          <input
                            type="number"
                            step={currentMotor.id === 4 ? "0.1" : "1"}
                            value={pos.distance}
                            onChange={(e) => handlePosChange(idx, e.target.value)}
                            className="w-16 p-1 border border-gray-300 rounded text-right focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                          />
                          <span className="text-gray-500 w-5">mm</span>
                        </div>
                      </div>
                      {currentMotor.id === 4 && (
                        <input
                          type="range"
                          min="0"
                          max="45"
                          step="0.1"
                          value={pos.distance}
                          onChange={(e) => handlePosChange(idx, e.target.value)}
                          className="w-full h-1.5 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-indigo-600"
                        />
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {motor.positions.map((pos, idx) => (
                    <div key={idx} className="text-[10px] px-1.5 py-0.5 bg-white border border-gray-300 rounded text-gray-600 flex gap-1 items-center">
                      <span className="font-medium">{pos.name}</span>
                      <span className="text-gray-400">({pos.distance}mm)</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
