export interface HexAction {
  Hex: string;
  Delay: number;
  Description: string;
  IsSelected: boolean;
}

export interface InstructionStep {
  id: string;
  IsSelected: boolean;
  Name: string;
  Loop: number;
  Parms: any[];
  HexActionList: HexAction[];
  Description: string;
}

export interface InstructionSet {
  id: string;
  name: string;
  instructions: InstructionStep[];
}

export interface MotorPosition {
  name: string;
  distance: number;
}

export interface MotorInfo {
  id: number;
  name: string;
  description: string;
  positions: MotorPosition[];
}
