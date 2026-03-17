import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, RefreshControl } from 'react-native';
import { TrendingUp, Users, Ticket, Zap } from 'lucide-react-native';

const API_BASE_URL = 'https://nightflow-api.vercel.app';

export default function VenueDashboardScreen() {
  const [analytics, setAnalytics] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchData = async () => {
    try {
      // Using seed-venue-sf as default for demo
      const res = await fetch(`${API_BASE_URL}/analytics/venue/seed-venue-sf`);
      if (res.ok) {
        const data = await res.json();
        setAnalytics(data);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const onRefresh = () => {
    setRefreshing(true);
    fetchData();
  };

  if (loading) return <View style={styles.container}><Text style={styles.loadingText}>Loading Metrics...</Text></View>;

  return (
    <ScrollView 
      style={styles.container} 
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#00FFCC" />}
    >
      <View style={styles.header}>
        <Text style={styles.title}>The Grand SF</Text>
        <Text style={styles.date}>Live Overview • {new Date().toLocaleDateString()}</Text>
      </View>

      <View style={styles.grid}>
        <MetricCard 
          label="Total Revenue" 
          value={`$${analytics?.totalRevenue || 0}`} 
          icon={<TrendingUp color="#00FFCC" size={20} />} 
          color="#00FFCC" 
        />
        <MetricCard 
          label="Tickets Sold" 
          value={analytics?.ticketsSold || 0} 
          icon={<Ticket color="#FF00FF" size={20} />} 
          color="#FF00FF" 
        />
        <MetricCard 
          label="Line Skips" 
          value={analytics?.lineSkipsSold || 0} 
          icon={<Zap color="#fbbf24" size={20} />} 
          color="#fbbf24" 
        />
        <MetricCard 
          label="Check-ins" 
          value={analytics?.checkIns || 0} 
          icon={<Users color="#38bdf8" size={20} />} 
          color="#38bdf8" 
        />
      </View>

      <Text style={styles.sectionTitle}>Upcoming Events</Text>
      <View style={styles.eventCard}>
        <View style={styles.eventInfo}>
          <Text style={styles.eventName}>Neon Nights SF</Text>
          <Text style={styles.eventDate}>Tonight • 10:00 PM</Text>
        </View>
        <View style={styles.eventStats}>
          <Text style={styles.eventStatValue}>84%</Text>
          <Text style={styles.eventStatLabel}>Full</Text>
        </View>
      </View>

      <TouchableOpacity style={styles.actionButton}>
        <Text style={styles.actionButtonText}>View Detailed Analytics</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const MetricCard = ({ label, value, icon, color }: any) => (
  <View style={styles.card}>
    <View style={styles.cardHeader}>
      {icon}
      <Text style={[styles.cardValue, { color }]}>{value}</Text>
    </View>
    <Text style={styles.cardLabel}>{label}</Text>
  </View>
);

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0A0A0A',
  },
  content: {
    padding: 20,
  },
  loadingText: {
    color: '#666',
    textAlign: 'center',
    marginTop: 100,
  },
  header: {
    marginBottom: 24,
  },
  title: {
    fontSize: 28,
    fontWeight: '900',
    color: '#fff',
  },
  date: {
    fontSize: 14,
    color: '#A0A0A0',
    marginTop: 4,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 32,
  },
  card: {
    width: '48%',
    backgroundColor: '#141414',
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#222',
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  cardValue: {
    fontSize: 20,
    fontWeight: '800',
  },
  cardLabel: {
    fontSize: 12,
    color: '#A0A0A0',
    fontWeight: '600',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#fff',
    marginBottom: 16,
  },
  eventCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#141414',
    padding: 20,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#222',
  },
  eventInfo: {
    flex: 1,
  },
  eventName: {
    fontSize: 18,
    fontWeight: '700',
    color: '#fff',
  },
  eventDate: {
    fontSize: 14,
    color: '#A0A0A0',
    marginTop: 2,
  },
  eventStats: {
    alignItems: 'flex-end',
  },
  eventStatValue: {
    fontSize: 18,
    fontWeight: '800',
    color: '#00FFCC',
  },
  eventStatLabel: {
    fontSize: 10,
    color: '#666',
    textTransform: 'uppercase',
    fontWeight: '700',
  },
  actionButton: {
    marginTop: 24,
    backgroundColor: '#222',
    padding: 16,
    borderRadius: 16,
    alignItems: 'center',
  },
  actionButtonText: {
    color: '#fff',
    fontWeight: '700',
  },
});
