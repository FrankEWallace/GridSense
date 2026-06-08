import React, {useEffect, useState, useCallback} from 'react';
import {
  View, Text, FlatList, StyleSheet, RefreshControl,
  TouchableOpacity, ActivityIndicator,
} from 'react-native';
import {api} from '../../services/api';
import {Alert, AlertSeverity} from '../../types';
import {MOCK_ALERTS} from '../../types';

const TEAL = '#00D4A3';

const SEVERITY_COLORS: Record<AlertSeverity, string> = {
  low: '#FFCC00', medium: '#FF9500', high: '#FF3B30', critical: '#AF52DE',
};

const CATEGORY_ICONS: Record<string, string> = {
  electricity: '⚡', water: '💧', security: '🛡️', system: '⚙️',
};

const FILTERS: {label: string; value: AlertSeverity | null}[] = [
  {label: 'All', value: null},
  {label: 'Critical', value: 'critical'},
  {label: 'High', value: 'high'},
  {label: 'Medium', value: 'medium'},
];

function AlertCard({alert, onDismiss}: {alert: Alert; onDismiss: () => void}) {
  const color = SEVERITY_COLORS[alert.severity];
  return (
    <View style={styles.alertCard}>
      <View style={[styles.alertBar, {backgroundColor: color}]} />
      <View style={styles.alertBody}>
        <View style={styles.alertTop}>
          <Text style={{fontSize: 20}}>{CATEGORY_ICONS[alert.category]}</Text>
          <View style={styles.alertText}>
            <Text style={styles.alertTitle}>{alert.title}</Text>
            <Text style={styles.alertBuilding}>{alert.building_name}</Text>
          </View>
          <View style={styles.alertMeta}>
            <View style={[styles.badge, {backgroundColor: color + '22'}]}>
              <Text style={[styles.badgeText, {color}]}>{alert.severity.toUpperCase()}</Text>
            </View>
          </View>
        </View>
        <Text style={styles.alertMsg}>{alert.message}</Text>
        <View style={styles.alertFooter}>
          <Text style={styles.alertTime}>{alert.created_at}</Text>
          <TouchableOpacity style={styles.dismissBtn} onPress={onDismiss}>
            <Text style={styles.dismissText}>✓ Dismiss</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

export default function AlertsScreen() {
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [filter, setFilter] = useState<AlertSeverity | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const data = await api.alerts.list();
      setAlerts(data);
    } catch {
      setAlerts(MOCK_ALERTS);
    } finally {
      setLoading(false);
    }
  }, []);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }, [load]);

  const dismiss = useCallback(async (id: number) => {
    try { await api.alerts.acknowledge(id); } catch {}
    setAlerts(prev => prev.filter(a => a.id !== id));
  }, []);

  useEffect(() => { load(); }, [load]);

  const filtered = filter ? alerts.filter(a => a.severity === filter) : alerts;

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={TEAL} />
      </View>
    );
  }

  return (
    <View style={styles.root}>
      {/* Filter pills */}
      <View style={styles.filters}>
        {FILTERS.map(f => (
          <TouchableOpacity
            key={String(f.value)}
            style={[styles.pill, filter === f.value && styles.pillActive]}
            onPress={() => setFilter(f.value)}>
            <Text style={[styles.pillText, filter === f.value && styles.pillTextActive]}>
              {f.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {filtered.length === 0 ? (
        <View style={styles.empty}>
          <Text style={styles.emptyIcon}>🔕</Text>
          <Text style={styles.emptyTitle}>No Active Alerts</Text>
          <Text style={styles.emptyMsg}>All systems operating normally</Text>
        </View>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={item => String(item.id)}
          contentContainerStyle={styles.list}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={TEAL} />}
          renderItem={({item}) => (
            <AlertCard alert={item} onDismiss={() => dismiss(item.id)} />
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {flex: 1, backgroundColor: '#F2F2F7'},
  center: {flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#F2F2F7'},
  filters: {
    flexDirection: 'row', gap: 8, paddingHorizontal: 16, paddingVertical: 12,
    backgroundColor: '#FFF', borderBottomWidth: 1, borderBottomColor: '#F2F2F7',
  },
  pill: {
    paddingHorizontal: 14, paddingVertical: 7, borderRadius: 20,
    backgroundColor: '#F2F2F7', borderWidth: 1, borderColor: '#E5E5EA',
  },
  pillActive: {backgroundColor: '#1A2E4A', borderColor: '#1A2E4A'},
  pillText: {fontSize: 13, fontWeight: '500', color: '#3C3C43'},
  pillTextActive: {color: '#FFF'},
  list: {padding: 16, gap: 12, paddingBottom: 32},
  alertCard: {
    backgroundColor: '#FFF', borderRadius: 16, flexDirection: 'row', overflow: 'hidden',
    shadowColor: '#000', shadowOffset: {width: 0, height: 2}, shadowOpacity: 0.05, shadowRadius: 8, elevation: 2,
  },
  alertBar: {width: 4},
  alertBody: {flex: 1, padding: 14, gap: 8},
  alertTop: {flexDirection: 'row', alignItems: 'flex-start', gap: 10},
  alertText: {flex: 1},
  alertTitle: {fontSize: 14, fontWeight: '600', color: '#1C1C1E'},
  alertBuilding: {fontSize: 11, color: '#8E8E93', marginTop: 2},
  alertMeta: {alignItems: 'flex-end'},
  badge: {paddingHorizontal: 7, paddingVertical: 3, borderRadius: 10},
  badgeText: {fontSize: 9, fontWeight: '700'},
  alertMsg: {fontSize: 13, color: '#3C3C43', lineHeight: 18},
  alertFooter: {flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between'},
  alertTime: {fontSize: 12, color: '#8E8E93'},
  dismissBtn: {
    backgroundColor: '#34C75915', paddingHorizontal: 12, paddingVertical: 5, borderRadius: 10,
  },
  dismissText: {fontSize: 12, fontWeight: '600', color: '#34C759'},
  empty: {flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12},
  emptyIcon: {fontSize: 64},
  emptyTitle: {fontSize: 18, fontWeight: '600', color: '#1C1C1E'},
  emptyMsg: {fontSize: 14, color: '#8E8E93'},
});
