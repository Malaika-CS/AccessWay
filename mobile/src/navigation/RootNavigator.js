import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAccessibility } from '../context/AccessibilityContext';
import { useAppData } from '../context/AppDataContext';
import WelcomeScreen from '../screens/WelcomeScreen';
import LoginScreen from '../screens/LoginScreen';
import HomeScreen from '../screens/HomeScreen';
import DashboardScreen from '../screens/DashboardScreen';
import MapScreen from '../screens/MapScreen';
import RoutePlannerScreen from '../screens/RoutePlannerScreen';
import ProfileScreen from '../screens/ProfileScreen';
import FinderScreen from '../screens/FinderScreen';
import BuildingDetailsScreen from '../screens/BuildingDetailsScreen';
import VoiceNavigationScreen from '../screens/VoiceNavigationScreen';
import FacilitiesScreen from '../screens/FacilitiesScreen';
import WashroomsReportScreen from '../screens/WashroomsReportScreen';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

const TABS = [
  ['Home', HomeScreen, 'home', 'Home'],
  ['Dashboard', DashboardScreen, 'speedometer', 'Dashboard'],
  ['Map', MapScreen, 'map', 'Map'],
  ['Routes', RoutePlannerScreen, 'navigate', 'Routes'],
  ['Profile', ProfileScreen, 'person-circle', 'Profile'],
];

function Tabs() {
  const { colors, scaleFont, reducedMotion } = useAccessibility();
  const insets = useSafeAreaInsets();
  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        animation: reducedMotion ? 'none' : 'fade',
        tabBarActiveTintColor: colors.navy,
        tabBarInactiveTintColor: colors.muted,
        tabBarLabelStyle: { fontSize: scaleFont(11.5), fontWeight: '700' },
        tabBarStyle: { backgroundColor: colors.surface, borderTopColor: colors.border, borderTopWidth: 1, minHeight: 62 + insets.bottom, paddingTop: 6 },
        tabBarItemStyle: { minHeight: 52 },
      }}
    >
      {TABS.map(([name, component, icon, label]) => (
        <Tab.Screen
          key={name}
          name={name}
          component={component}
          options={{
            tabBarLabel: label,
            tabBarAccessibilityLabel: `${label} tab`,
            tabBarIcon: ({ color, focused }) => <Ionicons name={focused ? icon : `${icon}-outline`} size={24} color={color} />,
          }}
        />
      ))}
    </Tab.Navigator>
  );
}

export default function RootNavigator() {
  const { session } = useAppData();
  const { reducedMotion } = useAccessibility();
  return (
    <Stack.Navigator screenOptions={{ headerShown: false, animation: reducedMotion ? 'none' : 'default' }}>
      {session ? (
        <>
          <Stack.Screen name="Main" component={Tabs} />
          <Stack.Screen name="Finder" component={FinderScreen} />
          <Stack.Screen name="BuildingDetails" component={BuildingDetailsScreen} />
          <Stack.Screen name="VoiceNavigation" component={VoiceNavigationScreen} />
          <Stack.Screen name="Facilities" component={FacilitiesScreen} />
          <Stack.Screen name="WashroomsReport" component={WashroomsReportScreen} />
        </>
      ) : (
        <>
          <Stack.Screen name="Welcome" component={WelcomeScreen} />
          <Stack.Screen name="Login" component={LoginScreen} />
        </>
      )}
    </Stack.Navigator>
  );
}
