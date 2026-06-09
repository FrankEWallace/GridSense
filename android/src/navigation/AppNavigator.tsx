import React from 'react';
import {createNativeStackNavigator} from '@react-navigation/native-stack';
import {createBottomTabNavigator} from '@react-navigation/bottom-tabs';
import {Text} from 'react-native';
import {useAuth} from '../context/AuthContext';
import LoginScreen from '../screens/auth/LoginScreen';
import DashboardScreen from '../screens/dashboard/DashboardScreen';
import AlertsScreen from '../screens/alerts/AlertsScreen';
import ControlsScreen from '../screens/controls/ControlsScreen';
import BuildingsScreen from '../screens/buildings/BuildingsScreen';
import BuildingDetailScreen from '../screens/buildings/BuildingDetailScreen';
import SensorDetailScreen from '../screens/sensors/SensorDetailScreen';
import ProfileScreen from '../screens/profile/ProfileScreen';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

const NAVY = '#1A2E4A';
const TEAL = '#00D4A3';

const TAB_ICONS: Record<string, string> = {
  Dashboard: '📊',
  Alerts: '🔔',
  Controls: '🎛️',
  Buildings: '🏢',
  Profile: '👤',
};

function MainTabs() {
  return (
    <Tab.Navigator
      screenOptions={({route}) => ({
        tabBarIcon: ({focused}) => (
          <Text style={{fontSize: 20, opacity: focused ? 1 : 0.5}}>
            {TAB_ICONS[route.name] ?? '●'}
          </Text>
        ),
        tabBarActiveTintColor: TEAL,
        tabBarInactiveTintColor: '#8E8E93',
        tabBarStyle: {
          backgroundColor: '#FFFFFF',
          borderTopColor: '#E5E5EA',
          paddingBottom: 4,
          height: 60,
        },
        tabBarLabelStyle: {fontSize: 11, fontWeight: '500'},
        headerStyle: {backgroundColor: NAVY},
        headerTintColor: '#FFFFFF',
        headerTitleStyle: {fontWeight: '700'},
      })}>
      <Tab.Screen name="Dashboard" component={DashboardScreen} />
      <Tab.Screen name="Alerts" component={AlertsScreen} />
      <Tab.Screen name="Controls" component={ControlsScreen} />
      <Tab.Screen name="Buildings" component={BuildingsScreen} />
      <Tab.Screen name="Profile" component={ProfileScreen} />
    </Tab.Navigator>
  );
}

export default function AppNavigator() {
  const {isAuthenticated} = useAuth();

  return (
    <Stack.Navigator screenOptions={{headerShown: false}}>
      {isAuthenticated ? (
        <>
          <Stack.Screen name="Main" component={MainTabs} />
          <Stack.Screen
            name="BuildingDetail"
            component={BuildingDetailScreen}
            options={({route}: any) => ({
              headerShown: true,
              title: (route.params as any)?.building?.name ?? 'Building',
              headerStyle: {backgroundColor: NAVY},
              headerTintColor: '#FFFFFF',
              headerTitleStyle: {fontWeight: '700'},
              headerBackTitleVisible: false,
            })}
          />
          <Stack.Screen
            name="SensorDetail"
            component={SensorDetailScreen}
            options={({route}: any) => ({
              headerShown: true,
              title: (route.params as any)?.sensor?.name ?? 'Sensor',
              headerStyle: {backgroundColor: NAVY},
              headerTintColor: '#FFFFFF',
              headerTitleStyle: {fontWeight: '700'},
              headerBackTitleVisible: false,
            })}
          />
        </>
      ) : (
        <Stack.Screen name="Login" component={LoginScreen} />
      )}
    </Stack.Navigator>
  );
}
