import { View, Text, StyleSheet, ScrollView } from 'react-native';

export default function HomeScreen(): JSX.Element {
  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.greeting}>Good morning! 💪</Text>
      <Text style={styles.subtitle}>Here's your plan for today.</Text>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Today's Workout</Text>
        <Text style={styles.cardBody}>Connect to GymSync API to load your plan.</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Daily Streak</Text>
        <Text style={styles.streakNumber}>—</Text>
        <Text style={styles.cardBody}>days in a row</Text>
      </View>

      <View style={[styles.card, styles.nudgeCard]}>
        <Text style={styles.nudgeText}>AI Nudge loading…</Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F9FAFB' },
  content: { padding: 20 },
  greeting: { fontSize: 26, fontWeight: '700', color: '#1F2937', marginBottom: 4 },
  subtitle: { fontSize: 14, color: '#6B7280', marginBottom: 20 },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
  },
  cardTitle: { fontSize: 16, fontWeight: '600', color: '#1F2937', marginBottom: 8 },
  cardBody: { fontSize: 14, color: '#6B7280' },
  streakNumber: { fontSize: 48, fontWeight: '800', color: '#2563EB' },
  nudgeCard: { backgroundColor: '#DBEAFE', borderWidth: 0 },
  nudgeText: { fontSize: 14, color: '#1E40AF', fontStyle: 'italic' },
});
