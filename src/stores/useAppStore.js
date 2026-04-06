import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { format } from 'date-fns';
import { getInitialDaytimeReflections, isDayPassed } from '../utils/dailyProgress';

export const INITIAL_DAILY_DATA = {
  morning: { completed: false, reverseVision: '', miniVision: '', identity: '' },
  daytime: {
    check1: false,
    check2: false,
    check3: false,
    reflections: getInitialDaytimeReflections(),
  },
  evening: { completed: false, energy: 5, tomorrowGoal: '' },
  isPassed: false,
};

const useAppStore = create(
  persist(
    (set) => ({
      user: {
        name: '重启者',
        joinedDate: new Date().toISOString(),
      },

      notificationsEnabled: true,

      dailyData: {},

      setMorningRitual: (data) => {
        const today = format(new Date(), 'yyyy-MM-dd');
        set((state) => {
          const current = state.dailyData[today] || INITIAL_DAILY_DATA;
          const nextDailyData = {
            ...current,
            morning: { ...data, completed: true },
          };
          return {
            dailyData: {
              ...state.dailyData,
              [today]: {
                ...nextDailyData,
                isPassed: isDayPassed(nextDailyData),
              },
            },
          };
        });
      },

      setDaytimeCheck: (checkIndex, reflection = {}) => {
        const today = format(new Date(), 'yyyy-MM-dd');
        set((state) => {
          const current = state.dailyData[today] || INITIAL_DAILY_DATA;
          const reflectionKey = `check${checkIndex}`;
          const daytime = {
            ...current.daytime,
            [reflectionKey]: true,
            reflections: {
              ...(current.daytime?.reflections || getInitialDaytimeReflections()),
              [reflectionKey]: {
                ...(current.daytime?.reflections?.[reflectionKey] || {}),
                ...reflection,
                completedAt: new Date().toISOString(),
              },
            },
          };
          const nextDailyData = {
            ...current,
            daytime,
          };
          return {
            dailyData: {
              ...state.dailyData,
              [today]: {
                ...nextDailyData,
                isPassed: isDayPassed(nextDailyData),
              },
            },
          };
        });
      },

      setEveningReview: (data) => {
        const today = format(new Date(), 'yyyy-MM-dd');
        set((state) => {
          const current = state.dailyData[today] || INITIAL_DAILY_DATA;
          const nextDailyData = {
            ...current,
            evening: { ...data, completed: true },
          };
          return {
            dailyData: {
              ...state.dailyData,
              [today]: {
                ...nextDailyData,
                isPassed: isDayPassed(nextDailyData),
              },
            },
          };
        });
      },

      setNotificationsEnabled: (enabled) => set(() => ({ notificationsEnabled: enabled })),

      updateUser: (userData) => set((state) => ({ user: { ...state.user, ...userData } })),
    }),
    {
      name: 'reboot2026-storage',
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);

export default useAppStore;
