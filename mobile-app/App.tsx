import React from 'react';
import { NavigationContainer, DefaultTheme } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Home, Ticket } from 'lucide-react-native';

import HomeScreen from './screens/HomeScreen';
import WalletScreen from './screens/WalletScreen';
import EventDetailScreen from './screens/EventDetailScreen';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

function HomeStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="HomeList" component={HomeScreen} />
      <Stack.Screen name="EventDetail" component={EventDetailScreen} />
    </Stack.Navigator>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <NavigationContainer theme={{
        ...DefaultTheme,
        dark: true,
        colors: {
          ...DefaultTheme.colors,
          primary: '#00FFCC',
          background: '#0A0A0A',
          card: '#141414',
          text: '#FFFFFF',
          border: '#2A2A2A',
          notification: '#FF00FF',
        },
      }}>
        <Tab.Navigator
          screenOptions={({ route }) => ({
            tabBarIcon: ({ color, size }) => {
              if (route.name === 'Discover') {
                return <Home color={color} size={size} />;
              } else if (route.name === 'Wallet') {
                return <Ticket color={color} size={size} />;
              }
            },
            tabBarActiveTintColor: '#00FFCC',
            tabBarInactiveTintColor: '#A0A0A0',
            headerStyle: { backgroundColor: '#141414', borderBottomWidth: 1, borderBottomColor: '#2A2A2A' },
            headerTintColor: '#fff',
            tabBarStyle: { backgroundColor: '#141414', borderTopColor: '#2A2A2A' },
          })}
        >
          <Tab.Screen name="Discover" component={HomeStack} />
          <Tab.Screen name="Wallet" component={WalletScreen} />
        </Tab.Navigator>
      </NavigationContainer>
    </SafeAreaProvider>
  );
}
