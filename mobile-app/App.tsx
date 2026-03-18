import { useState } from 'react';
import { NavigationContainer, DefaultTheme } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Home, Ticket, LayoutDashboard, ScanLine, XCircle } from 'lucide-react-native';
import { TouchableOpacity, Text, View } from 'react-native';

import HomeScreen from './screens/HomeScreen';
import WalletScreen from './screens/WalletScreen';
import EventDetailScreen from './screens/EventDetailScreen';
import ModeSelectionScreen from './screens/ModeSelectionScreen';
import VenueDashboardScreen from './screens/VenueDashboardScreen';
import ScannerScreen from './screens/ScannerScreen';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

import SkipDiscoveryScreen from './screens/SkipDiscoveryScreen';
import FastLanePassScreen from './screens/FastLanePassScreen';

type AppMode = 'LAUNCHER' | 'CONSUMER' | 'DASHBOARD' | 'SCANNER';

function ConsumerStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="HomeList" component={HomeScreen} />
      <Stack.Screen name="EventDetail" component={EventDetailScreen} />
      <Stack.Screen name="SkipDiscovery" component={SkipDiscoveryScreen} />
      <Stack.Screen name="FastLanePass" component={FastLanePassScreen} />
    </Stack.Navigator>
  );
}

export default function App() {
  const [mode, setMode] = useState<AppMode>('LAUNCHER');

  if (mode === 'LAUNCHER') {
    return (
      <SafeAreaProvider>
        <ModeSelectionScreen onSelectMode={setMode} />
      </SafeAreaProvider>
    );
  }

  const ExitButton = () => (
    <TouchableOpacity 
      onPress={() => setMode('LAUNCHER')} 
      style={{ marginRight: 15 }}
    >
      <XCircle color="#ff4444" size={24} />
    </TouchableOpacity>
  );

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
        {mode === 'CONSUMER' && (
          <Tab.Navigator
            screenOptions={({ route }) => ({
              tabBarIcon: ({ color, size }) => {
                if (route.name === 'Discover') return <Home color={color} size={size} />;
                if (route.name === 'Wallet') return <Ticket color={color} size={size} />;
              },
              tabBarActiveTintColor: '#00FFCC',
              tabBarInactiveTintColor: '#A0A0A0',
              headerStyle: { backgroundColor: '#141414', borderBottomWidth: 1, borderBottomColor: '#2A2A2A' },
              headerTintColor: '#fff',
              headerRight: () => <ExitButton />,
              tabBarStyle: { backgroundColor: '#141414', borderTopColor: '#2A2A2A' },
            })}
          >
            <Tab.Screen name="Discover" component={ConsumerStack} />
            <Tab.Screen name="Wallet" component={WalletScreen} />
          </Tab.Navigator>
        )}

        {mode === 'DASHBOARD' && (
          <Stack.Navigator>
            <Stack.Screen 
              name="VenueDashboard" 
              component={VenueDashboardScreen} 
              options={{ 
                title: 'Dashboard',
                headerStyle: { backgroundColor: '#141414' },
                headerTintColor: '#fff',
                headerRight: () => <ExitButton />
              }} 
            />
          </Stack.Navigator>
        )}

        {mode === 'SCANNER' && (
          <Stack.Navigator>
            <Stack.Screen 
              name="Scanner" 
              component={ScannerScreen} 
              options={{ 
                title: 'Staff Scanner',
                headerStyle: { backgroundColor: '#141414' },
                headerTintColor: '#fff',
                headerRight: () => <ExitButton />
              }} 
            />
          </Stack.Navigator>
        )}
      </NavigationContainer>
    </SafeAreaProvider>
  );
}

