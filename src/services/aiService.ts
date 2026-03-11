import { GoogleGenAI, Type } from '@google/genai';
import { InstructionStep, MotorInfo } from '../types';
import { v4 as uuidv4 } from 'uuid';

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export function generateHexCommand(address: number, functionCode: number, triggerMode: number, speed: number, distance: number): string {
  const buf = new Uint8Array(15);
  buf[0] = 0x5A;
  buf[1] = 0xA5;
  buf[2] = address;
  buf[3] = functionCode;
  buf[4] = triggerMode;
  buf[5] = speed;
  
  buf[6] = (distance >>> 24) & 0xFF;
  buf[7] = (distance >>> 16) & 0xFF;
  buf[8] = (distance >>> 8) & 0xFF;
  buf[9] = distance & 0xFF;
  
  let checksum = 0;
  for (let i = 2; i <= 9; i++) {
    checksum += buf[i];
  }
  
  buf[10] = (checksum >>> 8) & 0xFF;
  buf[11] = checksum & 0xFF;
  
  buf[12] = 0xFF;
  buf[13] = 0xFC;
  buf[14] = 0xFF;
  
  return Array.from(buf).map(b => b.toString(16).padStart(2, '0').toUpperCase()).join(' ') + ' ';
}

export async function generateInstructions(prompt: string, motors: MotorInfo[]): Promise<InstructionStep[]> {
  const motorDescriptions = motors.map(m => {
    const posStr = m.positions.map(p => `${p.name}(${p.distance}mm)`).join(', ');
    return `${m.id}. ${m.name} (${m.description}): ${posStr}`;
  }).join('\n');

  const systemInstruction = `
You are an AI assistant specialized in generating motor control instructions for a 6-motor device.
The device has 6 motors with the following predefined positions and distances:
${motorDescriptions}

Protocol specifications based on documentation:
- MotorID: 1 to 6 (Address)
- Command: 1 (Absolute move), 2 (Relative forward), 3 (Relative backward), 4 (Stop), 160 (0xA0 Global Start)
- TriggerMode: 0 (Immediate), 1 (Wait for global sync)
- Speed: 5 to 200 (default 10)
- Distance: Distance in micrometers (uM). For example, 10mm = 10000uM.

The instructions are in JSON format. Each step has:
- Name: "move", "loopstart", or "loopend"
- Loop: number (default 1, or loop count for loopstart/loopend)
- Description: string describing the step
- HexActionList: array of objects with MotorID, Command, TriggerMode, Speed, Distance, Delay, Description, IsSelected.

Generate a valid JSON array of instruction steps based on the user's request.
`;

  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: prompt,
    config: {
      systemInstruction,
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            Name: { type: Type.STRING, description: '"move", "loopstart", or "loopend"' },
            Loop: { type: Type.NUMBER },
            Description: { type: Type.STRING },
            HexActionList: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  MotorID: { type: Type.NUMBER },
                  Command: { type: Type.NUMBER },
                  TriggerMode: { type: Type.NUMBER },
                  Speed: { type: Type.NUMBER },
                  Distance: { type: Type.NUMBER },
                  Delay: { type: Type.NUMBER },
                  Description: { type: Type.STRING },
                  IsSelected: { type: Type.BOOLEAN },
                },
                required: ['MotorID', 'Command', 'TriggerMode', 'Speed', 'Distance', 'Delay', 'Description', 'IsSelected'],
              },
            },
            IsSelected: { type: Type.BOOLEAN },
            Parms: { type: Type.ARRAY, items: { type: Type.STRING } },
          },
          required: ['Name', 'Loop', 'Description', 'HexActionList', 'IsSelected', 'Parms'],
        },
      },
    },
  });

  const text = response.text;
  if (!text) return [];

  try {
    const parsed = JSON.parse(text);
    return parsed.map((item: any) => ({
      ...item,
      id: uuidv4(),
      HexActionList: item.HexActionList.map((action: any) => ({
        Hex: generateHexCommand(action.MotorID, action.Command, action.TriggerMode, action.Speed, action.Distance),
        Delay: action.Delay,
        Description: action.Description,
        IsSelected: action.IsSelected,
      }))
    }));
  } catch (e) {
    console.error('Failed to parse AI response', e);
    return [];
  }
}
