import React from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  TextInput, Switch, Alert, StatusBar, Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useTheme } from '../../src/theme';
import { Spacing, FontSize, FontWeight, Radii } from '../../src/theme/tokens';
import { Card } from '../../src/components/ui/Card';
import { useSettingsStore } from '../../src/stores';

export default function SettingsScreen() {
  const { colors, isDark } = useTheme();
  const {
    baseCurrency, setBaseCurrency,
    colorScheme, setColorScheme,
    userName, setUserName,
    privacyBlurEnabled, setPrivacyBlur,
    notificationsEnabled, setNotifications,
    biometricEnabled, setBiometric,
  } = useSettingsStore();

  const toggleTheme = () => {
    if (colorScheme === 'light') {
      setColorScheme('dark');
    } else if (colorScheme === 'dark') {
      setColorScheme('amoled');
    } else {
      setColorScheme('light');
    }
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background.primary }]} edges={['top']}>
      {Platform.OS !== 'web' && <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />}

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <MaterialCommunityIcons name="arrow-left" size={24} color={colors.text.primary} />
        </TouchableOpacity>
        <Text style={[styles.title, { color: colors.text.primary }]}>Settings</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContainer} showsVerticalScrollIndicator={false}>
        {/* Profile Section */}
        <Text style={[styles.sectionTitle, { color: colors.text.secondary }]}>PROFILE</Text>
        <Card padding={Spacing.md}>
          <View style={styles.profileRow}>
            <MaterialCommunityIcons name="account-circle" size={40} color={colors.accent.primary} />
            <View style={{ flex: 1 }}>
              <Text style={[styles.label, { color: colors.text.muted }]}>USER NAME</Text>
              <TextInput
                style={[styles.input, { color: colors.text.primary }]}
                value={userName}
                onChangeText={setUserName}
                placeholder="Enter your name"
                placeholderTextColor={colors.text.muted}
              />
            </View>
          </View>
        </Card>

        {/* Preferences Section */}
        <Text style={[styles.sectionTitle, { color: colors.text.secondary }]}>PREFERENCES</Text>
        <Card padding={0}>
          {/* Base Currency */}
          <TouchableOpacity
            style={[styles.listItem, { borderBottomColor: colors.border.default }]}
            onPress={() => {
              Alert.alert(
                'Base Currency',
                'Select your base currency',
                [
                  { text: 'INR (₹)', onPress: () => setBaseCurrency('INR') },
                  { text: 'USD ($)', onPress: () => setBaseCurrency('USD') },
                  { text: 'EUR (€)', onPress: () => setBaseCurrency('EUR') },
                  { text: 'GBP (£)', onPress: () => setBaseCurrency('GBP') },
                  { text: 'Cancel', style: 'cancel' },
                ]
              );
            }}
          >
            <View style={styles.listItemLeft}>
              <MaterialCommunityIcons name="currency-usd" size={22} color={colors.text.secondary} />
              <Text style={[styles.listItemText, { color: colors.text.primary }]}>Base Currency</Text>
            </View>
            <View style={styles.listItemRight}>
              <Text style={[styles.listItemVal, { color: colors.accent.primary }]}>{baseCurrency}</Text>
              <MaterialCommunityIcons name="chevron-right" size={20} color={colors.text.muted} />
            </View>
          </TouchableOpacity>

          {/* Theme Scheme */}
          <TouchableOpacity
            style={[styles.listItem, { borderBottomColor: colors.border.default }]}
            onPress={toggleTheme}
          >
            <View style={styles.listItemLeft}>
              <MaterialCommunityIcons name="palette" size={22} color={colors.text.secondary} />
              <Text style={[styles.listItemText, { color: colors.text.primary }]}>Theme Mode</Text>
            </View>
            <View style={styles.listItemRight}>
              <Text style={[styles.listItemVal, { color: colors.accent.primary }]}>
                {colorScheme.toUpperCase()}
              </Text>
              <MaterialCommunityIcons name="chevron-right" size={20} color={colors.text.muted} />
            </View>
          </TouchableOpacity>
        </Card>

        {/* Security & System */}
        <Text style={[styles.sectionTitle, { color: colors.text.secondary }]}>SECURITY & PRIVACY</Text>
        <Card padding={0}>
          {/* Privacy Blur */}
          <View style={[styles.switchItem, { borderBottomColor: colors.border.default }]}>
            <View style={styles.listItemLeft}>
              <MaterialCommunityIcons name="eye-off-outline" size={22} color={colors.text.secondary} />
              <View>
                <Text style={[styles.listItemText, { color: colors.text.primary }]}>Privacy Shield</Text>
                <Text style={[styles.subText, { color: colors.text.muted }]}>Blur financial values on dashboard</Text>
              </View>
            </View>
            <Switch
              value={privacyBlurEnabled}
              onValueChange={setPrivacyBlur}
              trackColor={{ false: colors.background.tertiary, true: colors.accent.primary }}
              thumbColor="#fff"
            />
          </View>

          {/* Biometrics */}
          <View style={[styles.switchItem, { borderBottomColor: colors.border.default }]}>
            <View style={styles.listItemLeft}>
              <MaterialCommunityIcons name="fingerprint" size={22} color={colors.text.secondary} />
              <View>
                <Text style={[styles.listItemText, { color: colors.text.primary }]}>Biometric Lock</Text>
                <Text style={[styles.subText, { color: colors.text.muted }]}>Request fingerprint or face recognition</Text>
              </View>
            </View>
            <Switch
              value={biometricEnabled}
              onValueChange={setBiometric}
              trackColor={{ false: colors.background.tertiary, true: colors.accent.primary }}
              thumbColor="#fff"
            />
          </View>

          {/* Notifications */}
          <View style={styles.switchItem}>
            <View style={styles.listItemLeft}>
              <MaterialCommunityIcons name="bell-ring-outline" size={22} color={colors.text.secondary} />
              <View>
                <Text style={[styles.listItemText, { color: colors.text.primary }]}>Notifications</Text>
                <Text style={[styles.subText, { color: colors.text.muted }]}>Daily expense and budget alerts</Text>
              </View>
            </View>
            <Switch
              value={notificationsEnabled}
              onValueChange={setNotifications}
              trackColor={{ false: colors.background.tertiary, true: colors.accent.primary }}
              thumbColor="#fff"
            />
          </View>
        </Card>

        {/* Footer info */}
        <View style={styles.footer}>
          <Text style={[styles.footerText, { color: colors.text.muted }]}>ExpenseTracker Pro v1.0.0</Text>
          <Text style={[styles.footerText, { color: colors.text.muted }]}>100% Offline-First · Local Database</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: Spacing.base, paddingVertical: Spacing.md,
  },
  backBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: FontSize.lg, fontWeight: FontWeight.bold },
  scrollContainer: { padding: Spacing.base, gap: Spacing.md, paddingBottom: 100 },
  sectionTitle: { fontSize: FontSize.xs, fontWeight: FontWeight.bold, letterSpacing: 1, marginTop: Spacing.sm },
  profileRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  label: { fontSize: FontSize.xs, fontWeight: FontWeight.semibold },
  input: { fontSize: FontSize.body, padding: 0, marginTop: 2, fontWeight: FontWeight.medium },
  listItem: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: Spacing.base, paddingVertical: Spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  listItemLeft: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  listItemText: { fontSize: FontSize.body, fontWeight: FontWeight.medium },
  listItemRight: { flexDirection: 'row', alignItems: 'center', gap: Spacing.xs },
  listItemVal: { fontSize: FontSize.body, fontWeight: FontWeight.semibold },
  switchItem: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: Spacing.base, paddingVertical: Spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  subText: { fontSize: FontSize.xs, marginTop: 2 },
  footer: { alignItems: 'center', gap: 4, marginTop: Spacing.xl, paddingBottom: Spacing.xl },
  footerText: { fontSize: FontSize.xs },
});
