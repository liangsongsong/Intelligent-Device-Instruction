import { MotorInfo, InstructionStep } from './types';
import { v4 as uuidv4 } from 'uuid';

export const MOTORS: MotorInfo[] = [
  {
    id: 1,
    name: '阀控电机',
    description: '控制阀控，12个定位点和原点，切换储液区及液路流道',
    positions: [
      { name: '原点', distance: 0 },
      { name: '点1', distance: 10 },
      { name: '点2', distance: 20 },
      { name: '点3', distance: 30 },
      { name: '点4', distance: 40 },
      { name: '点5', distance: 50 },
      { name: '点6', distance: 60 },
      { name: '点7', distance: 70 },
      { name: '点8', distance: 80 },
      { name: '点9', distance: 90 },
      { name: '点10', distance: 100 },
      { name: '点11', distance: 110 },
      { name: '点12', distance: 120 },
    ],
  },
  {
    id: 2,
    name: '磁吸电机',
    description: '控制磁吸，1个工作位置点和原点',
    positions: [
      { name: '原点', distance: 0 },
      { name: '工作位置', distance: 50 },
    ],
  },
  {
    id: 3,
    name: '耗材托盘电机',
    description: '控制耗材托盘，2个工作位置点和原点',
    positions: [
      { name: '原点', distance: 0 },
      { name: '工作位置1', distance: 100 },
      { name: '工作位置2', distance: 200 },
    ],
  },
  {
    id: 4,
    name: '活塞距离电机',
    description: '控制活塞距离，控制液体转移量 (0-45mm)',
    positions: [
      { name: '0mm(原点)', distance: 0 },
      { name: '10mm', distance: 10 },
      { name: '20mm', distance: 20 },
      { name: '30mm', distance: 30 },
      { name: '40mm', distance: 40 },
      { name: '45mm(最大)', distance: 45 },
    ],
  },
  {
    id: 5,
    name: 'PCR柔性下压电机',
    description: '控制PCR柔性下压，1个工作位置点和原点',
    positions: [
      { name: '原点', distance: 0 },
      { name: '工作位置', distance: 30 },
    ],
  },
  {
    id: 6,
    name: '活塞位置电机',
    description: '控制电机4的工作位置和原点位置',
    positions: [
      { name: '原点', distance: 0 },
      { name: '工作位置', distance: 80 },
    ],
  },
  {
    id: 7,
    name: '舱门电机',
    description: '控制舱门开关，2个工作位置点',
    positions: [
      { name: '原点(开门)', distance: 0 },
      { name: '工作位1(关门)', distance: 100 },
    ],
  },
];

export const INITIAL_INSTRUCTIONS: InstructionStep[] = [
  {
    id: uuidv4(),
    IsSelected: true,
    Name: 'move',
    Loop: 1,
    Parms: [],
    HexActionList: [
      {
        Hex: '5A A5 03 01 00 0A 00 01 4C 08 00 63 FF FC FF ',
        Delay: 0,
        Description: '',
        IsSelected: true,
      },
    ],
    Description: '3号电机',
  },
  {
    id: uuidv4(),
    IsSelected: true,
    Name: 'move',
    Loop: 1,
    Parms: [],
    HexActionList: [
      {
        Hex: '5A A5 06 01 00 0A 00 01 11 70 00 93 FF FC FF ',
        Delay: 0,
        Description: '',
        IsSelected: true,
      },
    ],
    Description: '6号电机前移',
  },
  {
    id: uuidv4(),
    IsSelected: true,
    Name: 'loopstart',
    Loop: 5,
    Parms: [],
    HexActionList: [],
    Description: '',
  },
  {
    id: uuidv4(),
    IsSelected: true,
    Name: 'move',
    Loop: 1,
    Parms: [],
    HexActionList: [
      {
        Hex: '5A A5 01 01 00 0A 00 03 0D 40 00 5C FF FC FF ',
        Delay: 0,
        Description: '',
        IsSelected: false,
      },
      {
        Hex: '5A A5 04 01 00 0A 00 00 9C 40 00 EB FF FC FF ',
        Delay: 0,
        Description: '',
        IsSelected: true,
      },
    ],
    Description: '4号电机循环',
  },
  {
    id: uuidv4(),
    IsSelected: true,
    Name: 'move',
    Loop: 1,
    Parms: [],
    HexActionList: [
      {
        Hex: '5A A5 01 01 00 0A 00 01 86 A0 01 33 FF FC FF ',
        Delay: 0,
        Description: '',
        IsSelected: false,
      },
      {
        Hex: '5A A5 04 01 00 0A 00 00 4E 20 00 7D FF FC FF ',
        Delay: 0,
        Description: '',
        IsSelected: true,
      },
    ],
    Description: '4号电机循环',
  },
  {
    id: uuidv4(),
    IsSelected: true,
    Name: 'loopend',
    Loop: 5,
    Parms: [],
    HexActionList: [],
    Description: '',
  },
  {
    id: uuidv4(),
    IsSelected: true,
    Name: 'move',
    Loop: 1,
    Parms: [],
    HexActionList: [
      {
        Hex: '5A A5 02 01 00 0F 00 00 46 50 00 A8 FF FC FF ',
        Delay: 0,
        Description: '',
        IsSelected: true,
      },
    ],
    Description: '2号电机',
  },
  {
    id: uuidv4(),
    IsSelected: true,
    Name: 'move',
    Loop: 1,
    Parms: [],
    HexActionList: [
      {
        Hex: '5A A5 05 01 00 32 00 00 46 50 00 CE FF FC FF ',
        Delay: 0,
        Description: '',
        IsSelected: true,
      },
    ],
    Description: '5号电机',
  },
  {
    id: uuidv4(),
    IsSelected: true,
    Name: 'move',
    Loop: 1,
    Parms: [],
    HexActionList: [
      {
        Hex: '5A A5 05 01 00 32 00 00 00 00 00 38 FF FC FF ',
        Delay: 0,
        Description: '',
        IsSelected: true,
      },
      {
        Hex: '5A A5 02 01 00 0A 00 00 00 00 00 0D FF FC FF ',
        Delay: 0,
        Description: '',
        IsSelected: true,
      },
    ],
    Description: '5号电机-归零',
  },
  {
    id: uuidv4(),
    IsSelected: true,
    Name: 'move',
    Loop: 1,
    Parms: [],
    HexActionList: [
      {
        Hex: '5A A5 06 01 00 14 00 00 00 00 00 1B FF FC FF ',
        Delay: 0,
        Description: '',
        IsSelected: true,
      },
    ],
    Description: '6号电机-归零',
  },
  {
    id: uuidv4(),
    IsSelected: true,
    Name: 'move',
    Loop: 1,
    Parms: [],
    HexActionList: [
      {
        Hex: '5A A5 04 01 00 14 00 00 00 00 00 19 FF FC FF ',
        Delay: 0,
        Description: '',
        IsSelected: true,
      },
      {
        Hex: '5A A5 01 01 00 14 00 00 00 00 00 16 FF FC FF ',
        Delay: 0,
        Description: '',
        IsSelected: true,
      },
    ],
    Description: '1-4号电机-归零',
  },
  {
    id: uuidv4(),
    IsSelected: true,
    Name: 'move',
    Loop: 1,
    Parms: [],
    HexActionList: [
      {
        Hex: '5A A5 03 01 00 14 00 00 00 00 00 18 FF FC FF ',
        Delay: 0,
        Description: '',
        IsSelected: true,
      },
    ],
    Description: '3号归零',
  },
];
