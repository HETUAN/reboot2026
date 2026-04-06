import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

export const configureNotificationHandler = () => {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
};

export const scheduleReminders = async () => {
  await Notifications.cancelAllScheduledNotificationsAsync();

  const reminders = [
    { title: '早晨仪式', body: '5分钟灵魂拷问，开启觉察的一天', hour: 6, minute: 0 },
    { title: '白天检查 1', body: '你在逃避什么困难的事？', hour: 11, minute: 0 },
    { title: '白天检查 2', body: '纪录片拍你现在的行为，会自豪吗？', hour: 14, minute: 0 },
    { title: '白天检查 3', body: '你在做推动核心目标的事吗？', hour: 17, minute: 0 },
    { title: '晚间复盘', body: '今日通关了吗？总结开启明天', hour: 21, minute: 0 },
  ];

  for (const reminder of reminders) {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: reminder.title,
        body: reminder.body,
        sound: 'default',
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DAILY,
        hour: reminder.hour,
        minute: reminder.minute,
      },
    });
  }
};

export const cancelReminders = async () => {
  await Notifications.cancelAllScheduledNotificationsAsync();
};

export const registerForPushNotificationsAsync = async () => {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('default', {
      name: 'default',
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#6366F1',
      enableVibration: true,
      showBadge: true,
    });
  }

  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;
  if (existingStatus !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }
  
  if (finalStatus !== 'granted') {
    return false;
  }

  return true;
};
