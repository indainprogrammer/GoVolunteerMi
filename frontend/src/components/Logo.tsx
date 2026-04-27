import React from 'react';
import { View, Text, Image, StyleSheet, ViewStyle } from 'react-native';
import { colors, font, radius, spacing } from '../theme';
import { LOGO_URL } from '../theme';

type Props = {
  size?: number;
  showWordmark?: boolean;
  variant?: 'default' | 'inverted'; // inverted = light wordmark on dark bg
  style?: ViewStyle;
};

export const Logo: React.FC<Props> = ({ size = 36, showWordmark = false, variant = 'default', style }) => {
  return (
    <View style={[styles.row, style]}>
      <View style={[styles.mark, { width: size, height: size, borderRadius: size / 5 }]}>
        <Image source={{ uri: LOGO_URL }} style={{ width: size, height: size }} resizeMode="cover" />
      </View>
      {showWordmark && (
        <View style={{ marginLeft: spacing.sm }}>
          <Text style={[
            styles.wordmark,
            { color: variant === 'inverted' ? colors.bg : colors.textPrimary },
          ]}>
            MI Volunteer
          </Text>
          <Text style={[
            styles.tagline,
            { color: variant === 'inverted' ? colors.sandstone : colors.textSecondary },
          ]}>
            Pure Michigan, pure impact
          </Text>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  mark: {
    backgroundColor: colors.bgTertiary,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  wordmark: { ...font.h3, fontSize: 18, lineHeight: 20 },
  tagline: { ...font.caption, fontSize: 11, marginTop: 2 },
});
