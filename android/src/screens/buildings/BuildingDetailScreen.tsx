import React, {useEffect, useState, useCallback} from 'react';
import {
  View, Text, ScrollView, StyleSheet,
  RefreshControl, ActivityIndicator, TouchableOpacity,
} from 'react-native';
import {api} from '../../services/api';
import {Building, DashboardData, Sensor, SystemStatus} from '../../types';
import {MOCK_DASHBOARD} from '../../types';

const TEAL = '#00D4A3';

function statusColor(s: SystemStatus): string {
  switch (s) {
    case 'normal': return '#34C759';
    case 'warning': return '#FF9500';
    case 'critical': return '#FF3B30';
    case 'offline': return '#8E8E93';
  }
}

const SENSOR_ICONS: Record<string, string> = {
  electricity_meter: '⚡', water_level: '💧', water_flow: '🌊',
  motion_sensor: '🚶', door_sensor: '🚪', temperature: '🌡️', pressure: '📊',
};

function StatusTile({icon, label, value, status}: {icon: string; label: string; value: string; status: SystemStatus}) {
  const color = statusColor(status);
  return (
    <View style={styles.tile}>
      <View style={[styles.tileIcon, {backgroundColor: color + '22'}]}>
        <Text style={{fontSize: 20}}>{icon}</Text>
      </View>
      <Text style={styles.tileValue}>{value}</Text>
      <Text style={styles.tileLabel}>{label}</Text>
    </View>
  );
}

function SensorRow({sensor, onPress}: {sensor: Sensor; onPress: () => void}) {
  const color = statusColor(sensor.status);
  const displayValue = sensor.unit
    ? `${sensor.value.toFixed(1)}${sensor.unit}`
    : sensor.value > 0 ? 'Active' : 'Inactive';
  return (
    <TouchableOpacity style={styles.sensorRow} onPress={onPress}>
      <View style={[styles.sensorIcon, {backgroundColor: color + '1A'}]}>
        <Text style={{fontSize: 18}}>{SENSOR_ICONS[sensor.type] ?? '📡'}</Text>
      </View>
      <View style={styles.sensorInfo}>
        <Text style={styles.sensorName}>{sensor.name}</Text>
        <Text style={styles.sensorTime}>{sensor.last_updated}</Text>
      </View>
      <View style={styles.sensorRight}>
        <Text style={styles.sensorValue}>{displayValue}</Text>
        <Text style={[styles.sensorStatus, {color}]}>{sensor.status}</Text>
      </View>
      <Text style={styles.chevron}>›</Text>
    </TouchableOpacity>
  );
}

export default function BuildingDetailScreen({route, navigation}: any) {
  const {building} = route.params as {building: Building};
  const [data, setData] = useState<DashboardData | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const result = await api.dashboard.get(building.id);
      setData(result);
    } catch {
      setData(MOCK_DASHBOARD);
    }
  }, [building.id]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }, [load]);

  useEffect(() => { load(); }, [load]);

  if (!data) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={TEAL} />
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.root}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={TEAL} />}>

      <View style={styles.grid}>
        <StatusTile icon="⚡" label="Electricity" value={`${Math.round(data.electricity_usage)} kW`} status={data.building.electricity_status} />
        <StatusTile icon="💧" label="Water" value={`${data.water_level}%`} status={data.building.water_status} />
        <StatusTile icon="🛡️" label="Security" value={data.security_armed ? 'Armed' : 'Disarmed'} status={data.building.security_status} />
      </View>

      <Text style={styles.sectionTitle}>Sensors</Text>
      <View style={styles.card}>
        {data.sensors.map((s, i) => (
          <React.Fragment key={s.id}>
            {i > 0 && <View style={styles.divider} />}
            <SensorRow
              sensor={s}
              onPress={() => navigation.navigate('SensorDetail', {sensor: s, buildingId: building.id})}
            />
          </React.Fragment>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: {flex: 1, backgroundColor: '#F2F2F7'},
  content: {padding: 16, paddingBottom: 32, gap: 16},
  center: {flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#F2F2F7'},
  grid: {flexDirection: 'row', gap: 10},
  tile: {
    flex: 1, backgroundColor: '#FFF', borderRadius: 14, paddingVertical: 16,
    alignItems: 'center', gap: 6,
    shadowColor: '#000', shadowOffset: {width: 0, height: 2}, shadowOpacity: 0.05, shadowRadius: 6, elevation: 2,
  },
  tileIcon: {width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center'},
  tileValue: {fontSize: 13, fontWeight: '700', color: '#1C1C1E'},
  tileLabel: {fontSize: 11, color: '#8E8E93'},
  sectionTitle: {fontSize: 16, fontWeight: '600', color: '#1C1C1E'},
  card: {
    backgroundColor: '#FFF', borderRadius: 16, overflow: 'hidden',
    shadowColor: '#000', shadowOffset: {width: 0, height: 2}, shadowOpacity: 0.04, shadowRadius: 8, elevation: 2,
  },
  divider: {height: 1, backgroundColor: '#F2F2F7', marginLeft: 62},
  sensorRow: {flexDirection: 'row', alignItems: 'center', padding: 14, gap: 12},
  sensorIcon: {width: 40, height: 40, borderRadius: 10, alignItems: 'center', justifyContent: 'center'},
  sensorInfo: {flex: 1},
  sensorName: {fontSize: 14, fontWeight: '500', color: '#1C1C1E'},
  sensorTime: {fontSize: 12, color: '#8E8E93', marginTop: 2},
  sensorRight: {alignItems: 'flex-end'},
  sensorValue: {fontSize: 15, fontWeight: '600', color: '#1C1C1E'},
  sensorStatus: {fontSize: 11, marginTop: 2, textTransform: 'capitalize'},
  chevron: {fontSize: 22, color: '#C7C7CC', marginLeft: 4},
});
