import type { ReactNode } from "react";
import { Pressable, StyleSheet, Switch, Text, View } from "react-native";

import { colors, fonts } from "@/theme/theme";

export function SettingGroup({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={styles.group}>
      <Text accessibilityRole="header" maxFontSizeMultiplier={1.6} style={styles.heading}>
        {title}
      </Text>
      <View style={styles.card}>{children}</View>
    </View>
  );
}

type SettingRowProps = {
  label: string;
  detail?: string | undefined;
  icon?: ReactNode;
  divided?: boolean;
};

function RowText({ label, detail, icon }: SettingRowProps) {
  return (
    <>
      {icon}
      <View style={styles.text}>
        <Text maxFontSizeMultiplier={1.6} style={styles.label}>
          {label}
        </Text>
        {detail ? (
          <Text maxFontSizeMultiplier={1.6} style={styles.detail}>
            {detail}
          </Text>
        ) : null}
      </View>
    </>
  );
}

export function PersonRow({ person }: { person: { name: string; email: string } }) {
  return (
    <View accessible style={styles.row}>
      <RowText label={person.name} detail={person.email} />
    </View>
  );
}

export function TextRow({ label, detail, icon, divided = false }: SettingRowProps) {
  return (
    <View accessible style={[styles.row, divided && styles.divided]}>
      <RowText label={label} detail={detail} icon={icon} />
    </View>
  );
}

type SwitchRowProps = SettingRowProps & {
  value: boolean;
  disabled?: boolean;
  onChange: (value: boolean) => void;
};

export function SwitchRow({
  label,
  detail,
  icon,
  divided = false,
  value,
  disabled = false,
  onChange,
}: SwitchRowProps) {
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel={detail ? `${label}. ${detail}` : label}
      accessibilityState={{ checked: value, disabled }}
      disabled={disabled}
      onPress={() => onChange(!value)}
      style={({ pressed }) => [
        styles.row,
        divided && styles.divided,
        pressed && styles.pressed,
        disabled && styles.disabled,
      ]}
    >
      <RowText label={label} detail={detail} icon={icon} />
      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        pointerEvents="none"
      >
        <Switch
          disabled={disabled}
          ios_backgroundColor={TRACK_OFF}
          thumbColor={colors.text}
          trackColor={{ false: TRACK_OFF, true: colors.accentBottom }}
          value={value}
        />
      </View>
    </Pressable>
  );
}

type ActionRowProps = SettingRowProps & {
  action: string;
  onPress: () => void;
};

export function ActionRow({
  label,
  detail,
  icon,
  divided = false,
  action,
  onPress,
}: ActionRowProps) {
  return (
    <View style={[styles.row, divided && styles.divided]}>
      <RowText label={label} detail={detail} icon={icon} />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${action}: ${label}`}
        onPress={onPress}
        style={({ pressed }) => [styles.action, pressed && styles.pressed]}
      >
        <Text maxFontSizeMultiplier={1.4} style={styles.actionText}>
          {action}
        </Text>
      </Pressable>
    </View>
  );
}

const TRACK_OFF = "rgba(255, 249, 244, 0.24)";

const styles = StyleSheet.create({
  group: { marginTop: 20, paddingHorizontal: 12 },
  heading: {
    paddingHorizontal: 12,
    paddingBottom: 8,
    fontFamily: fonts.semibold,
    fontSize: 14,
    color: colors.textMuted,
  },
  card: {
    overflow: "hidden",
    borderRadius: 22,
    borderWidth: 1,
    borderColor: colors.hairline,
    backgroundColor: colors.surface,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    minHeight: 56,
    paddingVertical: 8,
    paddingHorizontal: 16,
  },
  divided: { borderTopWidth: 1, borderTopColor: "rgba(255, 255, 255, 0.08)" },
  pressed: { backgroundColor: "rgba(255, 255, 255, 0.08)" },
  disabled: { opacity: 0.5 },
  text: { flex: 1, gap: 2 },
  label: { fontFamily: fonts.semibold, fontSize: 16, color: colors.text },
  detail: {
    fontFamily: fonts.medium,
    fontSize: 13,
    lineHeight: 18,
    color: colors.textMuted,
  },
  action: {
    minHeight: 44,
    paddingHorizontal: 16,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 22,
    backgroundColor: "rgba(255, 255, 255, 0.12)",
  },
  actionText: { fontFamily: fonts.semibold, fontSize: 15, color: colors.text },
});
