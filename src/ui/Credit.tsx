import { Linking, Pressable, StyleSheet, Text } from 'react-native';

import { t } from '../strings';
import { colors, fonts } from '../theme';

const SITE = 'dotdesignmedia.ro';

export function Credit() {
  const [before] = t('credit').split(SITE);
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={t('credit')}
      onPress={() => Linking.openURL(`https://${SITE}`).catch(() => {})}
      style={styles.link}>
      <Text style={styles.text}>
        {before}
        <Text style={styles.site}>{SITE}</Text>
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  link: { minHeight: 48, paddingHorizontal: 16, justifyContent: 'center' },
  text: { fontFamily: fonts.regular, fontSize: 15, color: colors.muted },
  site: { fontFamily: fonts.semibold, textDecorationLine: 'underline' },
});
