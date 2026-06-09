import React, {useEffect, useState, useCallback} from 'react';
import {
  View, Text, FlatList, StyleSheet,
  RefreshControl, ActivityIndicator, TouchableOpacity,
} from 'react-native';
import {api} from '../../services/api';
import {Building, SystemStatus} from '../../types';
import {MOCK_BUILDINGS} from '../../types';

const TEAL = '#00D4A3';

function statusColor(s: SystemStatus): string {
  switch (s) {
    case 'normal': return '#34C759';
    case 'warning': return '#FF9500';
    case 'critical': return '#FF3B30';
    case 'offline': return '#8E8E93';
  }
}

const TYPE_ICONS: Record<string, string> = {
  hotel: '🏨', hospital: '🏥', office: '🏢', residential: '🏠', commercial: '🏬',
};

function BuildingCard({building, onPress}: {building: Building; onPress: () => void}) {
  const overallStatus = (): SystemStatus => {
    const ss = [building.electricity_status, building.water_status, building.security_status];
    if (ss.includes('critical')) return 'critical';
    if (ss.includes('warning')) return 'warning';
    if (ss.includes('offline')) return 'offline';
    return 'normal';
  };
  const color = statusColor(overallStatus());

  return (
    <TouchableOpacity style={styles.card} onPress={onPress} activeOpacity={0.75}>
      <View style={[styles.typeIcon, {backgroundColor: color + '1A'}]}>
        <Text style={{fontSize: 24}}>{TYPE_ICONS[building.type] ?? '🏗️'}</Text>
      </View>

      <View style={styles.cardInfo}>
        <Text style={styles.cardName}>{building.name}</Text>
        <Text style={styles.cardAddr}>📍 {building.address}</Text>
        <View style={styles.systemRow}>
          <Text style={[styles.dot, {color: statusColor(building.electricity_status)}]}>⚡</Text>
          <Text style={[styles.dot, {color: statusColor(building.water_status)}]}>💧</Text>
          <Text style={[styles.dot, {color: statusColor(building.security_status)}]}>🛡️</Text>
        </View>
      </View>

      {building.active_alerts > 0 ? (
        <View style={styles.alertBadge}>
          <Text style={styles.alertBadgeText}>{building.active_alerts}</Text>
        </View>
      ) : null}

      <Text style={styles.chevron}>›</Text>
    </TouchableOpacity>
  );
}

export default function BuildingsScreen({navigation}: any) {
  const [buildings, setBuildings] = useState<Building[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const data = await api.buildings.list();
      setBuildings(data);
    } catch {
      setBuildings(MOCK_BUILDINGS);
    } finally {
      setLoading(false);
    }
  }, []);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }, [load]);

  useEffect(() => { load(); }, [load]);

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={TEAL} />
      </View>
    );
  }

  return (
    <FlatList
      style={styles.root}
      data={buildings}
      keyExtractor={item => String(item.id)}
      contentContainerStyle={styles.list}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={TEAL} />}
      renderItem={({item}) => (
        <BuildingCard
          building={item}
          onPress={() => navigation.navigate('BuildingDetail', {building: item})}
        />
      )}
    />
  );
}

const styles = StyleSheet.create({
  root: {flex: 1, backgroundColor: '#F2F2F7'},
  center: {flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#F2F2F7'},
  list: {padding: 16, gap: 12, paddingBottom: 32},
  card: {
    backgroundColor: '#FFF', borderRadius: 16, padding: 16,
    flexDirection: 'row', alignItems: 'center', gap: 14,
    shadowColor: '#000', shadowOffset: {width: 0, height: 2}, shadowOpacity: 0.05, shadowRadius: 8, elevation: 2,
  },
  typeIcon: {width: 52, height: 52, borderRadius: 13, alignItems: 'center', justifyContent: 'center'},
  cardInfo: {flex: 1, gap: 4},
  cardName: {fontSize: 14, fontWeight: '600', color: '#1C1C1E'},
  cardAddr: {fontSize: 12, color: '#8E8E93'},
  systemRow: {flexDirection: 'row', gap: 6, marginTop: 2},
  dot: {fontSize: 11},
  alertBadge: {
    width: 26, height: 26, borderRadius: 13,
    backgroundColor: '#FF3B30', alignItems: 'center', justifyContent: 'center',
  },
  alertBadgeText: {fontSize: 12, fontWeight: '700', color: '#FFF'},
  chevron: {fontSize: 22, color: '#C7C7CC'},
});
