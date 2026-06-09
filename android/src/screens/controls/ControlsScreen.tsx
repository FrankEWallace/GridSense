import React, {useEffect, useState, useCallback} from 'react';
import {
  View, Text, StyleSheet, ScrollView, Switch,
  ActivityIndicator, Alert as RNAlert,
} from 'react-native';
import {api} from '../../services/api';
import {DashboardData} from '../../types';
import {MOCK_DASHBOARD} from '../../types';
import {useBuilding} from '../../context/BuildingContext';

const TEAL = '#00D4A3';

interface ControlRowProps {
  label: string;
  description: string;
  icon: string;
  isOn: boolean;
  onToggle: (v: boolean) => void;
}

function ControlRow({label, description, icon, isOn, onToggle}: ControlRowProps) {
  return (
    <View style={styles.row}>
      <Text style={[styles.rowIcon, {color: isOn ? TEAL : '#8E8E93'}]}>{icon}</Text>
      <View style={styles.rowInfo}>
        <Text style={styles.rowLabel}>{label}</Text>
        <Text style={styles.rowDesc}>{description}</Text>
      </View>
      <Switch
        value={isOn}
        onValueChange={onToggle}
        trackColor={{false: '#E5E5EA', true: TEAL + '88'}}
        thumbColor={isOn ? TEAL : '#FFF'}
      />
    </View>
  );
}

function SectionCard({title, icon, color, children}: {title: string; icon: string; color: string; children: React.ReactNode}) {
  return (
    <View style={styles.section}>
      <View style={styles.sectionHeader}>
        <Text style={{fontSize: 18}}>{icon}</Text>
        <Text style={[styles.sectionTitle, {color}]}>{title}</Text>
      </View>
      <View style={styles.sectionCard}>{children}</View>
    </View>
  );
}

export default function ControlsScreen() {
  const {selectedBuildingId} = useBuilding();
  const [data, setData] = useState<DashboardData | null>(null);

  const load = useCallback(async () => {
    try {
      const result = await api.dashboard.get(selectedBuildingId);
      setData(result);
    } catch {
      setData(MOCK_DASHBOARD);
    }
  }, [selectedBuildingId]);

  useEffect(() => { load(); }, [load]);

  const confirm = useCallback((title: string, message: string, action: string, value: boolean) => {
    RNAlert.alert(title, message, [
      {text: 'Cancel', style: 'cancel'},
      {
        text: 'Confirm',
        style: 'destructive',
        onPress: async () => {
          try {
            await api.controls.execute(action, value, selectedBuildingId);
            await load();
          } catch {
            await load();
          }
        },
      },
    ]);
  }, [load, selectedBuildingId]);

  if (!data) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={TEAL} />
      </View>
    );
  }

  return (
    <ScrollView style={styles.root} contentContainerStyle={styles.content}>
      <SectionCard title="Power Management" icon="⚡" color="#FFCC00">
        <ControlRow
          label="Grid Supply (TANESCO)"
          description="Main utility grid connection"
          icon="🔌"
          isOn={!data.backup_power_active}
          onToggle={v =>
            confirm(
              v ? 'Restore Grid Power' : 'Switch to Backup',
              v ? 'Grid power supply will be restored.' : 'Building will switch to backup generator.',
              'backup_power', !v,
            )
          }
        />
        <View style={styles.divider} />
        <ControlRow
          label="Backup Generator"
          description="Emergency standby power"
          icon="⚡"
          isOn={data.backup_power_active}
          onToggle={v =>
            confirm(
              v ? 'Activate Generator' : 'Deactivate Generator',
              'This changes the active power source for the building.',
              'backup_power', v,
            )
          }
        />
      </SectionCard>

      <SectionCard title="Water Systems" icon="💧" color="#30A5FF">
        <ControlRow
          label="Water Pump"
          description="Rooftop tank refill pump"
          icon="⬆️"
          isOn={data.pump_status}
          onToggle={v =>
            confirm(
              v ? 'Activate Water Pump' : 'Stop Water Pump',
              v ? 'Pumping will begin to fill rooftop tanks.' : 'The water pump will be stopped.',
              'pump', v,
            )
          }
        />
      </SectionCard>

      <SectionCard title="Security" icon="🛡️" color="#34C759">
        <ControlRow
          label="Security System"
          description="Arm or disarm all zones"
          icon="🔐"
          isOn={data.security_armed}
          onToggle={v =>
            confirm(
              v ? 'Arm Security System' : 'Disarm Security System',
              v
                ? 'All motion, door, and perimeter sensors will be active.'
                : 'Security system will be disarmed for maintenance.',
              'security', v,
            )
          }
        />
      </SectionCard>

      <View style={styles.notice}>
        <Text style={styles.noticeText}>
          ⚠️ All control actions are logged and require confirmation. Changes affect live building systems.
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: {flex: 1, backgroundColor: '#F2F2F7'},
  content: {padding: 16, paddingBottom: 40, gap: 20},
  center: {flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#F2F2F7'},
  section: {gap: 10},
  sectionHeader: {flexDirection: 'row', alignItems: 'center', gap: 8},
  sectionTitle: {fontSize: 15, fontWeight: '600'},
  sectionCard: {
    backgroundColor: '#FFF', borderRadius: 16, overflow: 'hidden',
    shadowColor: '#000', shadowOffset: {width: 0, height: 2}, shadowOpacity: 0.05, shadowRadius: 8, elevation: 2,
  },
  row: {flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 14, gap: 12},
  rowIcon: {fontSize: 22, width: 28, textAlign: 'center'},
  rowInfo: {flex: 1},
  rowLabel: {fontSize: 14, fontWeight: '500', color: '#1C1C1E'},
  rowDesc: {fontSize: 12, color: '#8E8E93', marginTop: 2},
  divider: {height: 1, backgroundColor: '#F2F2F7', marginLeft: 56},
  notice: {
    backgroundColor: '#FF950015', borderRadius: 12, padding: 14,
    borderWidth: 1, borderColor: '#FF950030',
  },
  noticeText: {fontSize: 13, color: '#FF9500', lineHeight: 18},
});
