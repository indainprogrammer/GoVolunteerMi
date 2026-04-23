import React from 'react';
import { Tabs } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { colors, font } from '../../src/theme';

export default function NonprofitLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: colors.bgSecondary,
          borderTopColor: colors.border,
          borderTopWidth: 1,
          height: 72, paddingTop: 8, paddingBottom: 12,
        },
        tabBarActiveTintColor: colors.cherryRed,
        tabBarInactiveTintColor: colors.textTertiary,
        tabBarLabelStyle: { ...font.label, fontSize: 10, letterSpacing: 0.5 },
      }}
    >
      <Tabs.Screen name="dashboard" options={{
        title: 'Dashboard',
        tabBarIcon: ({ color }) => <Feather name="grid" size={22} color={color} />,
      }} />
      <Tabs.Screen name="new-opportunity" options={{
        title: 'Post',
        tabBarIcon: ({ color }) => <Feather name="plus-circle" size={22} color={color} />,
      }} />
      <Tabs.Screen name="approvals" options={{
        title: 'Approvals',
        tabBarIcon: ({ color }) => <Feather name="check-square" size={22} color={color} />,
      }} />
      <Tabs.Screen name="profile" options={{
        title: 'Profile',
        tabBarIcon: ({ color }) => <Feather name="user" size={22} color={color} />,
      }} />
    </Tabs>
  );
}
