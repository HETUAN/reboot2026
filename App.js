import React, { useEffect, useState } from 'react';
import 'react-native-gesture-handler';
import { View } from 'react-native';
import AppNavigator from './src/navigation/AppNavigator';
import LoadingScreen from './src/screens/LoadingScreen';
import useAppStore from './src/stores/useAppStore';

export default function App() {
  const [isBooting, setIsBooting] = useState(true);
  const notificationsEnabled = useAppStore((state) => state.notificationsEnabled);

  useEffect(() => {
    const setupNotifications = async () => {
      const {
        cancelReminders,
        configureNotificationHandler,
        registerForPushNotificationsAsync,
        scheduleReminders,
      } = await import('./src/services/notificationService');

      configureNotificationHandler();

      if (!notificationsEnabled) {
        await cancelReminders();
        return;
      }

      const isGranted = await registerForPushNotificationsAsync();

      if (isGranted) {
        await scheduleReminders();
      }
    };

    setupNotifications().catch((error) => {
      console.warn('Failed to initialize notifications', error);
    });

    const timer = setTimeout(() => {
      setIsBooting(false);
    }, 1800);

    return () => clearTimeout(timer);
  }, [notificationsEnabled]);

  return (
    <View style={{ flex: 1 }}>
      {isBooting ? <LoadingScreen /> : <AppNavigator />}
    </View>
  );
}
