import { useFonts } from 'expo-font';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect, useState, useCallback, useRef } from 'react';
import 'react-native-reanimated';
import { Platform, View, Text, ActivityIndicator, StyleSheet } from 'react-native';
import { SQLiteProvider, useSQLiteContext } from 'expo-sqlite';
import { initializeDatabase } from '../src/db';
import { ThemeProvider as AppThemeProvider } from '../src/theme';
import { useColorScheme } from '@/components/useColorScheme';

export { ErrorBoundary } from 'expo-router';

export const unstable_settings = { initialRouteName: '(tabs)' };

SplashScreen.preventAutoHideAsync();

// ─── OPFS coordination notes ──────────────────────────────────────────────────
//
// expo-sqlite on web uses an OPFS Web Worker with FileSystemSyncAccessHandle,
// which is EXCLUSIVE — only one handle per file at a time.
//
// Problems we solve:
//   1. Multi-tab conflict  → Web Locks API (navigator.locks)
//   2. Hot-reload conflict → Close DB on SQLiteCleanup unmount + auto-retry
//   3. WAL mode crash      → Already skipped on web in src/db/index.ts
//
// Flow on web:
//   a) Acquire exclusive Web Lock (blocks until previous tab/reload releases it)
//   b) Wait grace period for old OPFS worker to terminate
//   c) Mount SQLiteProvider
//   d) If OPFS still conflicts → onError fires → unmount → retry after delay
//   e) On unmount (hot-reload or tab close) → closeAsync() + release lock

const WEB_LOCK_NAME = 'expo-sqlite-opfs-single';
const OPFS_GRACE_MS  = 600;   // wait after acquiring lock before opening DB
const RETRY_DELAY_MS = 1200;  // wait before retrying after an OPFS error

// ─── Tiny loading screen shown during DB retry ─────────────────────────────────
function DbRetryScreen() {
  return (
    <View style={styles.loadingContainer}>
      <ActivityIndicator size="large" color="#6366F1" />
      <Text style={styles.loadingText}>Reconnecting database…</Text>
    </View>
  );
}

// ─── SQLiteCleanup: closes DB on BOTH page-unload AND hot-reload unmount ────────
function SQLiteCleanup({ onUnmount }: { onUnmount?: () => void }) {
  const db = useSQLiteContext();
  // Keep a stable ref so the unmount cleanup can always call the latest version
  const onUnmountRef = useRef(onUnmount);
  onUnmountRef.current = onUnmount;

  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;

    let closed = false;
    const closeDb = () => {
      if (closed) return;
      closed = true;
      db.closeAsync().catch(() => {});
    };

    // Page-level unload events
    window.addEventListener('pagehide', closeDb);
    window.addEventListener('beforeunload', closeDb);

    return () => {
      window.removeEventListener('pagehide', closeDb);
      window.removeEventListener('beforeunload', closeDb);

      // ← KEY FIX: also close when component unmounts during hot-reload.
      //   Without this, the OPFS worker stays alive and the next mount fails
      //   with "createSyncAccessHandle: another handle is already open".
      closeDb();
      onUnmountRef.current?.();
    };
  }, [db]);

  return null;
}

// ─── Root layout ──────────────────────────────────────────────────────────────
export default function RootLayout() {
  const [loaded, fontError] = useFonts({
    SpaceMono: require('../assets/fonts/SpaceMono-Regular.ttf'),
  });

  useEffect(() => { if (fontError) throw fontError; }, [fontError]);
  useEffect(() => { if (loaded) SplashScreen.hideAsync(); }, [loaded]);

  if (!loaded) return null;
  return <RootLayoutNav />;
}

function RootLayoutNav() {
  const colorScheme = useColorScheme();

  // dbKey: incrementing this forces SQLiteProvider to fully remount (retry)
  const [dbKey,   setDbKey]   = useState(0);
  // dbReady: false = waiting for OPFS lock / grace period / retry delay
  const [dbReady, setDbReady] = useState(Platform.OS !== 'web');
  // retrying: true = show the "reconnecting" screen between unmount and remount
  const [retrying, setRetrying] = useState(false);

  // Stable ref for the Web Lock release function
  const releaseLockRef = useRef<(() => void) | null>(null);

  // ── Web Lock + grace period ────────────────────────────────────────────────
  const acquireDb = useCallback(() => {
    if (Platform.OS !== 'web') return;

    setDbReady(false);

    if (typeof navigator === 'undefined' || !navigator.locks) {
      // Fallback for environments without Web Locks API
      setTimeout(() => setDbReady(true), RETRY_DELAY_MS);
      return;
    }

    navigator.locks.request(
      WEB_LOCK_NAME,
      { mode: 'exclusive' },
      () => new Promise<void>((resolve) => {
        releaseLockRef.current = resolve;
        // Grace period: give the old OPFS worker time to finish async teardown
        setTimeout(() => setDbReady(true), OPFS_GRACE_MS);
      })
    );
  }, []);

  // Run once on mount
  useEffect(() => {
    acquireDb();
    return () => {
      // Release the lock when this component unmounts (tab close / nav away)
      releaseLockRef.current?.();
      releaseLockRef.current = null;
    };
  }, [acquireDb]);

  // ── OPFS error → retry ────────────────────────────────────────────────────
  const handleDbError = useCallback((error: Error) => {
    console.warn('[SQLite] OPFS error, will retry:', error.message);

    if (Platform.OS !== 'web') return;

    // Release the current Web Lock so that the subsequent acquireDb() retry request isn't blocked by ourselves
    if (releaseLockRef.current) {
      releaseLockRef.current();
      releaseLockRef.current = null;
    }

    // Defer parent state update to avoid updating RootLayoutNav while SQLiteProvider is rendering
    setTimeout(() => {
      setRetrying(true);
      setTimeout(() => {
        setRetrying(false);
        setDbKey((k) => k + 1);
        acquireDb();
      }, RETRY_DELAY_MS);
    }, 0);
  }, [acquireDb]);

  // ── Called by SQLiteCleanup when it unmounts (hot-reload) ─────────────────
  // Release our Web Lock so the grace timer in acquireDb can start fresh
  const handleCleanupUnmount = useCallback(() => {
    releaseLockRef.current?.();
    releaseLockRef.current = null;
  }, []);

  // ── Render ─────────────────────────────────────────────────────────────────
  if (retrying) return <DbRetryScreen />;
  if (!dbReady)  return null; // splash screen is still visible

  return (
    <SQLiteProvider
      key={dbKey}
      databaseName="expensetracker.db"
      onInit={initializeDatabase}
      onError={handleDbError}
    >
      <SQLiteCleanup onUnmount={handleCleanupUnmount} />
      <AppThemeProvider>
        <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
          <Stack>
            <Stack.Screen name="(tabs)"  options={{ headerShown: false }} />
            <Stack.Screen name="modal"   options={{ presentation: 'modal' }} />
            <Stack.Screen name="expense" options={{ headerShown: false }} />
            <Stack.Screen name="settings" options={{ headerShown: false }} />
          </Stack>
        </ThemeProvider>
      </AppThemeProvider>
    </SQLiteProvider>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#0F172A',
    gap: 16,
  },
  loadingText: {
    color: '#94A3B8',
    fontSize: 15,
    fontWeight: '500',
  },
});
