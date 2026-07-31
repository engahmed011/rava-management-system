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
    { id: 'PS5-01', name: 'PS5 Station 01', category: 'PS5', active: false, isPaused: false, isStaffMode: false, count: 0, time: 600, initialMinutes: 10, endTime: null, lastCountedMinute: 0, imageUrl: GAME_IMAGES.PS5 },
    { id: 'PS5-02', name: 'PS5 Station 02', category: 'PS5', active: false, isPaused: false, isStaffMode: false, count: 0, time: 600, initialMinutes: 10, endTime: null, lastCountedMinute: 0, imageUrl: GAME_IMAGES.PS5 },
    { id: 'Car-1', name: 'Racing Simulator 1', category: 'Car', active: false, isPaused: false, isStaffMode: false, count: 0, time: 600, initialMinutes: 10, endTime: null, lastCountedMinute: 0, imageUrl: GAME_IMAGES.Car },
    { id: 'Car-2', name: 'Racing Simulator 2', category: 'Car', active: false, isPaused: false, isStaffMode: false, count: 0, time: 600, initialMinutes: 10, endTime: null, lastCountedMinute: 0, imageUrl: GAME_IMAGES.Car },
    { id: 'Motor-1', name: 'MotoGP Simulator 1', category: 'Motor', active: false, isPaused: false, isStaffMode: false, count: 0, time: 600, initialMinutes: 10, endTime: null, lastCountedMinute: 0, imageUrl: GAME_IMAGES.Motor },
    { id: 'VR-01', name: 'Oculus VR Arena', category: 'VR', active: false, isPaused: false, isStaffMode: false, count: 0, time: 600, initialMinutes: 10, endTime: null, lastCountedMinute: 0, imageUrl: GAME_IMAGES.VR },
  ],
  branch_2: [
    { id: 'PS5-01', name: 'VIP PS5 Room 1', category: 'PS5', active: false, isPaused: false, isStaffMode: false, count: 0, time: 600, initialMinutes: 10, endTime: null, lastCountedMinute: 0, imageUrl: GAME_IMAGES.PS5 },
    { id: 'PS5-02', name: 'VIP PS5 Room 2', category: 'PS5', active: false, isPaused: false, isStaffMode: false, count: 0, time: 600, initialMinutes: 10, endTime: null, lastCountedMinute: 0, imageUrl: GAME_IMAGES.PS5 },
    { id: 'Car-1', name: 'SuperCar Rig 1', category: 'Car', active: false, isPaused: false, isStaffMode: false, count: 0, time: 600, initialMinutes: 10, endTime: null, lastCountedMinute: 0, imageUrl: GAME_IMAGES.Car },
    { id: 'Billiards-1', name: 'Billiards Table 1', category: 'Billiards', active: false, isPaused: false, isStaffMode: false, count: 0, time: 600, initialMinutes: 10, endTime: null, lastCountedMinute: 0, imageUrl: GAME_IMAGES.Billiards },
  ],
  branch_3: [
    { id: 'PS5-01', name: 'Executive PS5 Suite', category: 'PS5', active: false, isPaused: false, isStaffMode: false, count: 0, time: 600, initialMinutes: 10, endTime: null, lastCountedMinute: 0, imageUrl: GAME_IMAGES.PS5 },
    { id: 'Car-1', name: 'Formula 1 Cockpit', category: 'Car', active: false, isPaused: false, isStaffMode: false, count: 0, time: 600, initialMinutes: 10, endTime: null, lastCountedMinute: 0, imageUrl: GAME_IMAGES.Car },
    { id: 'Arcade-1', name: 'Retro Arcade Cabinet', category: 'Arcade', active: false, isPaused: false, isStaffMode: false, count: 0, time: 600, initialMinutes: 10, endTime: null, lastCountedMinute: 0, imageUrl: GAME_IMAGES.Arcade },
  ],
};
