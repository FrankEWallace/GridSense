import React, {useEffect, useState} from 'react';
import {
  View, Text, ScrollView, StyleSheet,
  ActivityIndicator,
} from 'react-native';
import {api} from '../../services/api';
import {Sensor, SensorReading, SensorReadingsResponse} from '../../types';

const TEAL = '#00D4A3';

function BarChart({readings, unit}: {readings: SensorReading[]; unit: string}) {
  const data = [...readings].slice(0, 24).reverse();
  if (data.length === 0) return null;
  const max = Math.max(...data.map(r => r.value), 0.1);
  const CHART_H = 130;

  return (
    <View style={styles.chart}>
      <View style={styles.bars}>
        {data.map((r, i) => (
          <View key={i} style={styles.barCol}>
            <View style={[styles.bar, {height: Math.max(4, (r.value / max) * CHART_H)}]} />
          </View>
        ))}
      </View>
      <View style={styles.chartFooter}>
        <Text style={styles.chartTime}>{data[0]?.recorded_at.slice(11, 16)}</Text>
        <Text style={styles.chartTime}>{unit}</Text>
        <Text style={styles.chartTime}>{data[data.length - 1]?.recorded_at.slice(11, 16)}</Text>
      </View>
    </View>
  );
}

function StatTile({label, value}: {label: string; value: string}) {
  return (
    <View style={styles.statTile}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

export default function SensorDetailScreen({route}: any) {
  const {sensor, buildingId} = route.params as {sensor: Sensor; buildingId: number};
  const [response, setResponse] = useState<SensorReadingsResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.sensors.readings(buildingId, sensor.id)
      .then(setResponse)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [buildingId, sensor.id]);

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={TEAL} />
      </View>
    );
  }

  const readings = response?.readings ?? [];
  const unit = response?.unit ?? sensor.unit;
  const vals = readings.map(r => r.value);
  const min = vals.length ? Math.min(...vals) : 0;
  const max = vals.length ? Math.max(...vals) : 0;
  const avg = vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : 0;

  return (
    <ScrollView style={styles.root} contentContainerStyle={styles.content}>
      {readings.length === 0 ? (
        <View style={styles.empty}>
          <Text style={styles.emptyIcon}>📡</Text>
          <Text style={styles.emptyTitle}>No History Yet</Text>
          <Text style={styles.emptyMsg}>Readings appear once the edge device starts syncing.</Text>
        </View>
      ) : (
        <>
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Last 24 Hours</Text>
            <BarChart readings={readings} unit={unit} />
          </View>

          <View style={styles.statsRow}>
            <StatTile label="Min" value={`${min.toFixed(1)}${unit}`} />
            <StatTile label="Avg" value={`${avg.toFixed(1)}${unit}`} />
            <StatTile label="Max" value={`${max.toFixed(1)}${unit}`} />
          </View>
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: {flex: 1, backgroundColor: '#F2F2F7'},
  content: {padding: 16, paddingBottom: 40, gap: 16},
  center: {flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#F2F2F7'},
  card: {
    backgroundColor: '#FFF', borderRadius: 16, padding: 16,
    shadowColor: '#000', shadowOffset: {width: 0, height: 2}, shadowOpacity: 0.05, shadowRadius: 8, elevation: 2,
    gap: 12,
  },
  sectionTitle: {fontSize: 15, fontWeight: '600', color: '#1C1C1E'},
  chart: {gap: 6},
  bars: {
    flexDirection: 'row', alignItems: 'flex-end', height: 130,
    gap: 3, paddingHorizontal: 4,
  },
  barCol: {flex: 1, alignItems: 'center', justifyContent: 'flex-end'},
  bar: {width: '100%', backgroundColor: TEAL, borderRadius: 3},
  chartFooter: {
    flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 4,
  },
  chartTime: {fontSize: 10, color: '#8E8E93'},
  statsRow: {flexDirection: 'row', gap: 10},
  statTile: {
    flex: 1, backgroundColor: '#FFF', borderRadius: 14, paddingVertical: 14,
    alignItems: 'center', gap: 4,
    shadowColor: '#000', shadowOffset: {width: 0, height: 2}, shadowOpacity: 0.05, shadowRadius: 6, elevation: 2,
  },
  statValue: {fontSize: 15, fontWeight: '700', color: '#1C1C1E'},
  statLabel: {fontSize: 11, color: '#8E8E93'},
  empty: {flex: 1, alignItems: 'center', justifyContent: 'center', paddingTop: 80, gap: 12},
  emptyIcon: {fontSize: 56},
  emptyTitle: {fontSize: 18, fontWeight: '600', color: '#1C1C1E'},
  emptyMsg: {fontSize: 13, color: '#8E8E93', textAlign: 'center'},
});
