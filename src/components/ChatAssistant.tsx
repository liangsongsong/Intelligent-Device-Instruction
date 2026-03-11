import { useState, useRef, useEffect } from 'react';
import { Send, Bot, User, Loader2 } from 'lucide-react';
import { generateInstructions } from '../services/aiService';
import { InstructionStep, MotorInfo } from '../types';
import { motion } from 'motion/react';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  isGenerating?: boolean;
}

interface Props {
  onAddInstructions: (instructions: InstructionStep[]) => void;
  motors: MotorInfo[];
}

export default function ChatAssistant({ onAddInstructions, motors }: Props) {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: '1',
      role: 'assistant',
      content: '你好！我是智能指令编排助手。你可以用自然语言告诉我你需要设备执行什么动作，例如：“让3号电机移动到工作位置，然后让4号电机循环5次”。我会为你生成对应的控制指令。',
    },
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;

    const userMsg: Message = { id: Date.now().toString(), role: 'user', content: input.trim() };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setIsLoading(true);

    const assistantMsgId = (Date.now() + 1).toString();
    setMessages((prev) => [...prev, { id: assistantMsgId, role: 'assistant', content: '正在思考并生成指令...', isGenerating: true }]);

    try {
      const instructions = await generateInstructions(userMsg.content, motors);
      
      if (instructions && instructions.length > 0) {
        // Flatten instructions so each step has at most one HexAction
        const flattenedInstructions: InstructionStep[] = [];
        
        instructions.forEach(inst => {
          if (inst.Name === 'move' && inst.HexActionList && inst.HexActionList.length > 1) {
            inst.HexActionList.forEach((action, idx) => {
              flattenedInstructions.push({
                ...inst,
                id: Date.now().toString() + '-' + Math.random().toString(36).substring(2, 9),
                HexActionList: [action],
                Description: `${inst.Description || 'AI 生成动作'} (${idx + 1}/${inst.HexActionList.length})`
              });
            });
          } else {
            flattenedInstructions.push({
              ...inst,
              id: Date.now().toString() + '-' + Math.random().toString(36).substring(2, 9)
            });
          }
        });

        onAddInstructions(flattenedInstructions);
        setMessages((prev) => 
          prev.map((msg) => 
            msg.id === assistantMsgId 
              ? { ...msg, content: `已成功生成 ${flattenedInstructions.length} 条指令并添加到序列中。你可以继续添加或修改。`, isGenerating: false } 
              : msg
          )
        );
      } else {
        setMessages((prev) => 
          prev.map((msg) => 
            msg.id === assistantMsgId 
              ? { ...msg, content: '抱歉，我未能理解你的指令或生成失败，请尝试更详细地描述。', isGenerating: false } 
              : msg
          )
        );
      }
    } catch (error) {
      console.error(error);
      setMessages((prev) => 
        prev.map((msg) => 
          msg.id === assistantMsgId 
            ? { ...msg, content: '生成指令时发生错误，请检查网络或 API 密钥设置。', isGenerating: false } 
            : msg
        )
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-100 flex flex-col h-full overflow-hidden">
      <div className="p-4 border-b border-gray-100 bg-indigo-50/50 flex items-center gap-2">
        <Bot className="w-5 h-5 text-indigo-600" />
        <h2 className="text-lg font-semibold text-gray-800">AI 编排助手</h2>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.map((msg) => (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            key={msg.id}
            className={`flex gap-3 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}
          >
            <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${
              msg.role === 'user' ? 'bg-indigo-100 text-indigo-600' : 'bg-emerald-100 text-emerald-600'
            }`}>
              {msg.role === 'user' ? <User className="w-5 h-5" /> : <Bot className="w-5 h-5" />}
            </div>
            <div className={`max-w-[80%] rounded-2xl p-3 text-sm ${
              msg.role === 'user' 
                ? 'bg-indigo-600 text-white rounded-tr-none' 
                : 'bg-gray-100 text-gray-800 rounded-tl-none'
            }`}>
              {msg.isGenerating ? (
                <div className="flex items-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  {msg.content}
                </div>
              ) : (
                <p className="whitespace-pre-wrap leading-relaxed">{msg.content}</p>
              )}
            </div>
          </motion.div>
        ))}
        <div ref={messagesEndRef} />
      </div>

      <div className="p-4 border-t border-gray-100 bg-gray-50/50">
        <form onSubmit={handleSubmit} className="relative">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="输入自然语言指令..."
            disabled={isLoading}
            className="w-full pl-4 pr-12 py-3 bg-white border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-shadow disabled:bg-gray-50 disabled:text-gray-400"
          />
          <button
            type="submit"
            disabled={!input.trim() || isLoading}
            className="absolute right-2 top-1/2 -translate-y-1/2 p-2 text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors disabled:text-gray-300 disabled:hover:bg-transparent"
          >
            <Send className="w-5 h-5" />
          </button>
        </form>
      </div>
    </div>
  );
}
