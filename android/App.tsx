import React from 'react';
import {StatusBar} from 'react-native';
import {NavigationContainer} from '@react-navigation/native';
import {SafeAreaProvider} from 'react-native-safe-area-context';
import {AuthProvider} from './src/context/AuthContext';
import {BuildingProvider} from './src/context/BuildingContext';
import AppNavigator from './src/navigation/AppNavigator';

export default function App() {
  return (
    <SafeAreaProvider>
      <StatusBar barStyle="light-content" backgroundColor="#1A2E4A" />
      <AuthProvider>
        <BuildingProvider>
          <NavigationContainer>
            <AppNavigator />
          </NavigationContainer>
        </BuildingProvider>
      </AuthProvider>
    </SafeAreaProvider>
  );
}
