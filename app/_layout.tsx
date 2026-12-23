import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import 'react-native-reanimated';

import { ScanProvider } from '@/context/scan-context';
import { StudentsProvider } from '@/context/students-context';
import { useColorScheme } from '@/hooks/use-color-scheme';

export const unstable_settings = {
  anchor: '(tabs)',
};

export default function RootLayout() {
  const colorScheme = useColorScheme();

  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      {/* StudentsProvider wraps everything: every screen in the app can call useStudents() */}
      <StudentsProvider>
        <ScanProvider>
          <Stack>
            <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
            <Stack.Screen name="modal" options={{ presentation: 'modal', title: 'Modal' }} />
            <Stack.Screen name="scan-id" options={{ title: 'Scan Student ID' }} />
          </Stack>
        </ScanProvider>
        <StatusBar style="auto" />
      </StudentsProvider>
    </ThemeProvider>
  );
}
