import { BranchInfo, GameDevice } from '../types';
import { GAME_IMAGES } from './constants';

export const INITIAL_BRANCHES: BranchInfo[] = [
  {
    id: 'branch_1',
    name: 'فرع مدينة نصر (Nasr City)',
    accessCode: '1010',
    chatId: '',
    telegramToken: '',
    price: 120,
    standardMinutes: 10,
    manualAdjustment: 0,
  },
  {
    id: 'branch_2',
    name: 'فرع التجمع الخامس (Fifth Settlement)',
    accessCode: '2020',
    chatId: '',
    telegramToken: '',
    price: 130,
    standardMinutes: 10,
    manualAdjustment: 0,
  },
  {
    id: 'branch_3',
    name: 'فرع المعادي (Maadi VIP)',
    accessCode: '3030',
    chatId: '',
    telegramToken: '',
    price: 150,
    standardMinutes: 10,
    manualAdjustment: 0,
  },
];

export const INITIAL_GAMES_PER_BRANCH: Record<string, GameDevice[]> = {
  branch_1: [
    { id: 'Timer-01', name: 'جهاز تايمر 01 (VIP)', deviceType: 'timer', category: 'Timer', active: false, isPaused: false, isStaffMode: false, count: 0, time: 600, initialMinutes: 10, endTime: null, lastCountedMinute: 0 },
    { id: 'Timer-02', name: 'جهاز تايمر 02', deviceType: 'timer', category: 'Timer', active: false, isPaused: false, isStaffMode: false, count: 0, time: 600, initialMinutes: 10, endTime: null, lastCountedMinute: 0 },
    { id: 'Quick-01', name: 'جهاز جيم سريع 1', deviceType: 'quick_game', category: 'Quick Game', active: false, isPaused: false, isStaffMode: false, count: 0, time: 600, initialMinutes: 10, endTime: null, lastCountedMinute: 0 },
    { id: 'Quick-02', name: 'جهاز جيم سريع 2', deviceType: 'quick_game', category: 'Quick Game', active: false, isPaused: false, isStaffMode: false, count: 0, time: 600, initialMinutes: 10, endTime: null, lastCountedMinute: 0 },
  ],
  branch_2: [
    { id: 'Timer-01', name: 'جهاز تايمر 01', deviceType: 'timer', category: 'Timer', active: false, isPaused: false, isStaffMode: false, count: 0, time: 600, initialMinutes: 10, endTime: null, lastCountedMinute: 0 },
    { id: 'Quick-01', name: 'جهاز جيم سريع 1', deviceType: 'quick_game', category: 'Quick Game', active: false, isPaused: false, isStaffMode: false, count: 0, time: 600, initialMinutes: 10, endTime: null, lastCountedMinute: 0 },
  ],
  branch_3: [
    { id: 'Timer-01', name: 'جهاز تايمر 01 Suite', deviceType: 'timer', category: 'Timer', active: false, isPaused: false, isStaffMode: false, count: 0, time: 600, initialMinutes: 10, endTime: null, lastCountedMinute: 0 },
    { id: 'Quick-01', name: 'جهاز جيم سريع 1', deviceType: 'quick_game', category: 'Quick Game', active: false, isPaused: false, isStaffMode: false, count: 0, time: 600, initialMinutes: 10, endTime: null, lastCountedMinute: 0 },
  ],
};
