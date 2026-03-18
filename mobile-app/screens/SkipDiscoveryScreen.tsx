import React, { useEffect, useState, useRef } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  FlatList, 
  TouchableOpacity, 
  ActivityIndicator, 
  SafeAreaView,
  StatusBar,
  Animated,
  Dimensions
} from 'react-native';
import { Zap, Clock, Users, ArrowRight, ShieldCheck, TrendingUp } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';

const { width } = Dimensions.get('window');
const API_BASE_URL = 'http://localhost:3000'; // Development API

export default function SkipDiscoveryScreen({ navigation }: any) {
  const [events, setEvents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    fetchEvents();
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 800,
      useNativeDriver: true,
    }).start();
  }, []);

  const fetchEvents = async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/events`);
      const data = await res.json();
      // Filter for events with fast lane enabled (price > 0)
      setEvents(data.filter((e: any) => e.fastLanePrice > 0));
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handlePurchase = (event: any) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    // In a real app, this would initiate a native Stripe flow or open a WebView
    // For now, we'll navigate to a mock pass screen
    navigation.navigate('FastLanePass', { 
      eventId: event.id,
      venueName: event.venue?.name,
      eventName: event.name 
    });
  };

  const renderEvent = ({ item, index }: { item: any; index: number }) => (
    <Animated.View style={[styles.card, { opacity: fadeAnim }]}>
      <View style={styles.cardHeader}>
        <View>
          <Text style={styles.venueName}>{item.venue?.name || 'Venue'}</Text>
          <Text style={styles.eventName}>{item.name}</Text>
        </View>
        <View style={styles.badge}>
          <TrendingUp size={12} color="#00FFCC" />
          <Text style={styles.badgeText}>HOT</Text>
        </View>
      </View>

      <View style={styles.telemetryRow}>
        <View style={styles.stat}>
          <Clock size={16} color="#A0A0A0" />
          <Text style={styles.statValue}>{item.waitTimeMinutes || 30}m</Text>
          <Text style={styles.statLabel}>WAIT</Text>
        </View>
        <View style={styles.divider} />
        <View style={styles.stat}>
          <Users size={16} color="#A0A0A0" />
          <Text style={styles.statValue}>{Math.round(((item.fastLaneSold || 0) / (item.fastLaneCapacity || 100)) * 100)}%</Text>
          <Text style={styles.statLabel}>FULL</Text>
        </View>
        <View style={styles.divider} />
        <View style={styles.stat}>
          <Zap size={16} color="#FF00FF" fill="#FF00FF" />
          <Text style={[styles.statValue, { color: '#FF00FF' }]}>${item.fastLanePrice || 20}</Text>
          <Text style={styles.statLabel}>SKIP</Text>
        </View>
      </View>

      <TouchableOpacity 
        style={styles.buyBtn}
        onPress={() => handlePurchase(item)}
        activeOpacity={0.8}
      >
        <Text style={styles.buyBtnText}>SKIP THE LINE NOW</Text>
        <ArrowRight size={18} color="#000" />
      </TouchableOpacity>
    </Animated.View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" />
      <View style={styles.header}>
        <View style={styles.titleContainer}>
          <Zap size={24} color="#00FFCC" fill="#00FFCC" />
          <Text style={styles.headerTitle}>FAST LANE</Text>
        </View>
        <Text style={styles.headerSubtitle}>TONIGHT IN SAN FRANCISCO</Text>
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color="#00FFCC" />
        </View>
      ) : (
        <FlatList
          data={events}
          keyExtractor={item => item.id}
          renderItem={renderEvent}
          contentContainerStyle={styles.listContent}
          ListHeaderComponent={
            <View style={styles.infoBanner}>
               <ShieldCheck size={20} color="#00FFCC" />
               <Text style={styles.infoText}>Guaranteed <Text style={{ color: '#fff', fontWeight: 'bold' }}>5-minute entry</Text> at all supported venues.</Text>
            </View>
          }
          ListEmptyComponent={
            <Text style={styles.emptyText}>No Fast Lane events active right now.</Text>
          }
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 10,
  },
  titleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerTitle: {
    color: '#fff',
    fontSize: 32,
    fontWeight: '900',
    fontStyle: 'italic',
    letterSpacing: -1,
  },
  headerSubtitle: {
    color: 'rgba(255,255,255,0.4)',
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 2,
    marginTop: 4,
  },
  listContent: {
    padding: 20,
    paddingBottom: 40,
  },
  infoBanner: {
    backgroundColor: 'rgba(0, 255, 204, 0.05)',
    borderWidth: 1,
    borderColor: 'rgba(0, 255, 204, 0.2)',
    borderRadius: 16,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 24,
  },
  infoText: {
    color: 'rgba(255,255,255,0.7)',
    fontSize: 13,
    flex: 1,
  },
  card: {
    backgroundColor: '#111',
    borderRadius: 24,
    padding: 24,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.05)',
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 24,
  },
  venueName: {
    color: '#00FFCC',
    fontSize: 14,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  eventName: {
    color: '#fff',
    fontSize: 22,
    fontWeight: '800',
    marginTop: 4,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(0, 255, 204, 0.1)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  badgeText: {
    color: '#00FFCC',
    fontSize: 10,
    fontWeight: '900',
  },
  telemetryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderRadius: 16,
    padding: 16,
    marginBottom: 24,
  },
  stat: {
    alignItems: 'center',
    flex: 1,
  },
  statValue: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '900',
    marginTop: 4,
  },
  statLabel: {
    color: 'rgba(255,255,255,0.3)',
    fontSize: 10,
    fontWeight: '800',
    marginTop: 2,
  },
  divider: {
    width: 1,
    backgroundColor: 'rgba(255,255,255,0.1)',
    marginHorizontal: 10,
  },
  buyBtn: {
    backgroundColor: '#00FFCC',
    height: 60,
    borderRadius: 18,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 10,
  },
  buyBtnText: {
    color: '#000',
    fontSize: 15,
    fontWeight: '900',
    textTransform: 'uppercase',
  },
  emptyText: {
    color: 'rgba(255,255,255,0.4)',
    textAlign: 'center',
    marginTop: 40,
    fontSize: 14,
  }
});
