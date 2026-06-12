import React from 'react';
import {View, Text, StyleSheet, TouchableOpacity, ActivityIndicator} from 'react-native';
import {useAuth} from '../../context/AuthContext';

const NAVY = '#1A2E4A';
const TEAL = '#00D4A3';

export default function ProfileScreen() {
  const {user, logout, isLoading} = useAuth();

  return (
    <View style={styles.root}>
      {user && (
        <View style={styles.card}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{user.name.charAt(0).toUpperCase()}</Text>
          </View>
          <Text style={styles.name}>{user.name}</Text>
          <Text style={styles.email}>{user.email}</Text>
        </View>
      )}

      <View style={styles.section}>
        <TouchableOpacity
          style={styles.signOutBtn}
          onPress={logout}
          disabled={isLoading}>
          {isLoading ? (
            <ActivityIndicator color="#FF3B30" />
          ) : (
            <Text style={styles.signOutText}>Sign Out</Text>
          )}
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {flex: 1, backgroundColor: '#F2F2F7', padding: 16, gap: 20},
  card: {
    backgroundColor: '#FFF', borderRadius: 16, padding: 24,
    alignItems: 'center', gap: 8,
    shadowColor: '#000', shadowOffset: {width: 0, height: 2}, shadowOpacity: 0.05, shadowRadius: 8, elevation: 2,
  },
  avatar: {
    width: 72, height: 72, borderRadius: 36,
    backgroundColor: NAVY, alignItems: 'center', justifyContent: 'center',
  },
  avatarText: {fontSize: 28, fontWeight: '700', color: TEAL},
  name: {fontSize: 18, fontWeight: '600', color: '#1C1C1E'},
  email: {fontSize: 14, color: '#8E8E93'},
  section: {marginTop: 8},
  signOutBtn: {
    backgroundColor: '#FF3B3015', borderRadius: 14, padding: 16,
    alignItems: 'center', borderWidth: 1, borderColor: '#FF3B3030',
  },
  signOutText: {fontSize: 15, fontWeight: '600', color: '#FF3B30'},
});
