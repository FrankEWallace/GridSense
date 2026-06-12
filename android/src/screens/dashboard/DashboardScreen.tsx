import React, {useEffect, useState, useCallback} from 'react';
import {
  View, Text, ScrollView, StyleSheet, RefreshControl,
  ActivityIndicator, TouchableOpacity,
} from 'react-native';
import {api} from '../../services/api';
import {DashboardData, Sensor, Alert, SystemStatus, Building} from '../../types';
import {MOCK_DASHBOARD, MOCK_BUILDINGS} from '../../types';
import {useBuilding} from '../../context/BuildingContext';

const TEAL = '#00D4A3';

function statusColor(s: SystemStatus): string {
  switch (s) {
    case 'normal': return '#34C759';
    case 'warning': return '#FF9500';
    case 'critical': return '#FF3B30';
    case 'offline': return '#8E8E93';
  }
}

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

function SensorRow({sensor}: {sensor: Sensor}) {
  const color = statusColor(sensor.status);
  const icons: Record<string, string> = {
    electricity_meter: '⚡', water_level: '💧', water_flow: '🌊',
    motion_sensor: '🚶', door_sensor: '🚪', temperature: '🌡️', pressure: '📊',
  };
  const displayValue = sensor.unit
    ? `${sensor.value.toFixed(1)}${sensor.unit}`
    : sensor.value > 0 ? 'Active' : 'Inactive';
  return (
    <View style={styles.sensorRow}>
      <View style={[styles.sensorIcon, {backgroundColor: color + '1A'}]}>
        <Text style={{fontSize: 18}}>{icons[sensor.type] ?? '📡'}</Text>
      </View>
      <View style={styles.sensorInfo}>
        <Text style={styles.sensorName}>{sensor.name}</Text>
        <Text style={styles.sensorTime}>{sensor.last_updated}</Text>
      </View>
      <View style={styles.sensorRight}>
        <Text style={styles.sensorValue}>{displayValue}</Text>
        <Text style={[styles.sensorStatus, {color}]}>{sensor.status}</Text>
      </View>
    </View>
  );
}

function AlertRow({alert}: {alert: Alert}) {
  const colors: Record<string, string> = {
    low: '#FFCC00', medium: '#FF9500', high: '#FF3B30', critical: '#AF52DE',
  };
  const icons: Record<string, string> = {
    electricity: '⚡', water: '💧', security: '🛡️', system: '⚙️',
  };
  const color = colors[alert.severity];
  return (
    <View style={styles.alertRow}>
      <View style={[styles.alertBar, {backgroundColor: color}]} />
      <Text style={{fontSize: 20, marginRight: 10}}>{icons[alert.category]}</Text>
      <View style={styles.alertInfo}>
        <Text style={styles.alertTitle}>{alert.title}</Text>
        <Text style={styles.alertMsg} numberOfLines={2}>{alert.message}</Text>
      </View>
      <View style={styles.alertRight}>
        <View style={[styles.severityBadge, {backgroundColor: color + '22'}]}>
          <Text style={[styles.severityText, {color}]}>{alert.severity.toUpperCase()}</Text>
        </View>
        <Text style={styles.alertTime}>{alert.created_at}</Text>
      </View>
    </View>
  );
}

function BuildingPicker({buildings, selectedId, onSelect}: {
  buildings: Building[];
  selectedId: number;
  onSelect: (id: number) => void;
}) {
  if (buildings.length <= 1) return null;
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={styles.pickerBar}
      contentContainerStyle={styles.pickerContent}>
      {buildings.map(b => (
        <TouchableOpacity
          key={b.id}
          style={[styles.pill, b.id === selectedId && styles.pillActive]}
          onPress={() => onSelect(b.id)}>
          <Text style={[styles.pillText, b.id === selectedId && styles.pillTextActive]}>
            {b.name}
          </Text>
        </TouchableOpacity>
      ))}
    </ScrollView>
  );
}

export default function DashboardScreen() {
  const {selectedBuildingId, selectBuilding, buildings, setBuildings} = useBuilding();
  const [data, setData] = useState<DashboardData | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const result = await api.dashboard.get(selectedBuildingId);
      setData(result);
    } catch {
      setData(MOCK_DASHBOARD);
    }
  }, [selectedBuildingId]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }, [load]);

  // Load buildings once on mount
  useEffect(() => {
    if (buildings.length === 0) {
      api.buildings.list()
        .then(setBuildings)
        .catch(() => setBuildings(MOCK_BUILDINGS));
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Reload dashboard whenever selected building changes
  useEffect(() => { load(); }, [load]);

  if (!data) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={TEAL} />
      </View>
    );
  }

  return (
    <View style={styles.root}>
      <BuildingPicker
        buildings={buildings}
        selectedId={selectedBuildingId}
        onSelect={selectBuilding}
      />
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={TEAL} />}>

        {/* Building Header */}
        <View style={styles.buildingCard}>
          <View style={styles.buildingInfo}>
            <Text style={styles.buildingName}>{data.building.name}</Text>
            <Text style={styles.buildingAddr}>📍 {data.building.address}</Text>
          </View>
          {data.building.active_alerts > 0 && (
            <View style={styles.alertBadge}>
              <Text style={styles.alertBadgeText}>🔔 {data.building.active_alerts}</Text>
            </View>
          )}
        </View>

        {/* Status Grid */}
        <View style={styles.grid}>
          <StatusTile icon="⚡" label="Electricity" value={`${Math.round(data.electricity_usage)} kW`} status={data.building.electricity_status} />
          <StatusTile icon="💧" label="Water" value={`${data.water_level}%`} status={data.building.water_status} />
          <StatusTile icon="🛡️" label="Security" value={data.security_armed ? 'Armed' : 'Disarmed'} status={data.building.security_status} />
        </View>

        {/* Sensors */}
        <Text style={styles.sectionTitle}>Live Sensors</Text>
        <View style={styles.card}>
          {data.sensors.map((s, i) => (
            <React.Fragment key={s.id}>
              {i > 0 && <View style={styles.divider} />}
              <SensorRow sensor={s} />
            </React.Fragment>
          ))}
        </View>

        {/* Recent Alerts */}
        {data.recent_alerts.length > 0 && (
          <>
            <Text style={styles.sectionTitle}>Recent Alerts</Text>
            <View style={styles.card}>
              {data.recent_alerts.slice(0, 3).map((a, i) => (
                <React.Fragment key={a.id}>
                  {i > 0 && <View style={styles.divider} />}
                  <AlertRow alert={a} />
                </React.Fragment>
              ))}
            </View>
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {flex: 1, backgroundColor: '#F2F2F7'},
  content: {padding: 16, paddingBottom: 32, gap: 16},
  center: {flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#F2F2F7'},
  pickerBar: {
    backgroundColor: '#FFF',
    borderBottomWidth: 1, borderBottomColor: '#E5E5EA',
    flexGrow: 0,
  },
  pickerContent: {paddingHorizontal: 12, paddingVertical: 10, gap: 8, flexDirection: 'row'},
  pill: {
    paddingHorizontal: 14, paddingVertical: 7, borderRadius: 20,
    backgroundColor: '#F2F2F7', borderWidth: 1, borderColor: '#E5E5EA',
  },
  pillActive: {backgroundColor: '#1A2E4A', borderColor: '#1A2E4A'},
  pillText: {fontSize: 13, fontWeight: '500', color: '#3C3C43'},
  pillTextActive: {color: '#FFF'},
  buildingCard: {
    backgroundColor: '#FFF', borderRadius: 16, padding: 16,
    flexDirection: 'row', alignItems: 'center',
    shadowColor: '#000', shadowOffset: {width: 0, height: 2}, shadowOpacity: 0.05, shadowRadius: 8, elevation: 2,
  },
  buildingInfo: {flex: 1},
  buildingName: {fontSize: 15, fontWeight: '600', color: '#1C1C1E'},
  buildingAddr: {fontSize: 12, color: '#8E8E93', marginTop: 3},
  alertBadge: {backgroundColor: '#FF3B3015', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 20},
  alertBadgeText: {fontSize: 12, fontWeight: '600', color: '#FF3B30'},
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
  alertRow: {flexDirection: 'row', alignItems: 'center', padding: 12, gap: 10},
  alertBar: {width: 4, height: 52, borderRadius: 2},
  alertInfo: {flex: 1},
  alertTitle: {fontSize: 14, fontWeight: '600', color: '#1C1C1E'},
  alertMsg: {fontSize: 12, color: '#8E8E93', marginTop: 2},
  alertRight: {alignItems: 'flex-end', gap: 4},
  severityBadge: {paddingHorizontal: 7, paddingVertical: 3, borderRadius: 10},
  severityText: {fontSize: 9, fontWeight: '700'},
  alertTime: {fontSize: 11, color: '#8E8E93'},
});
