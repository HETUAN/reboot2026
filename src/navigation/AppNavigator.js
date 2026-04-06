import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import DashboardScreen from '../screens/DashboardScreen';
import MorningRitualScreen from '../screens/MorningRitualScreen';
import DaytimeCheckScreen from '../screens/DaytimeCheckScreen';
import EveningReviewScreen from '../screens/EveningReviewScreen';
import WeeklyReviewScreen from '../screens/WeeklyReviewScreen';

const Stack = createNativeStackNavigator();

const AppNavigator = () => {
  return (
    <NavigationContainer>
      <Stack.Navigator
        initialRouteName="Dashboard"
        screenOptions={{
          headerShown: false,
        }}
      >
        <Stack.Screen name="Dashboard" component={DashboardScreen} />
        <Stack.Screen name="MorningRitual" component={MorningRitualScreen} />
        <Stack.Screen name="DaytimeCheck" component={DaytimeCheckScreen} />
        <Stack.Screen name="EveningReview" component={EveningReviewScreen} />
        <Stack.Screen name="HistoryData" component={WeeklyReviewScreen} />
      </Stack.Navigator>
    </NavigationContainer>
  );
};

export default AppNavigator;
