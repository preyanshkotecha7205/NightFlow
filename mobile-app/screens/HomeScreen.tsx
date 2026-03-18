import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator } from 'react-native';
import { Zap, ArrowRight, Clock } from 'lucide-react-native';

export default function HomeScreen({ navigation }: any) {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Standard simulator localhost address mapping or explicit IP is better, but using localhost for mac dev
    fetch('http://localhost:3000/events')
      .then(res => res.json())
      .then(data => {
        setEvents(data);
        setLoading(false);
      })
      .catch(err => {
        console.error(err);
        setLoading(false);
      });
  }, []);

  const renderEvent = ({ item }: { item: any }) => (
    <TouchableOpacity 
      style={styles.card}
      onPress={() => navigation.navigate('EventDetail', { event: item })}
    >
      <View style={{ marginBottom: 8 }}>
        <Text style={styles.eventName}>{item.name}</Text>
        <Text style={styles.venueName}>{item.venue?.name || 'Local Venue'}</Text>
      </View>
      <View style={styles.detailsRow}>
        <Text style={styles.date}>{new Date(item.date).toLocaleDateString()}</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
           <Clock size={12} color="#A0A0A0" />
           <Text style={styles.date}>{item.waitTimeMinutes || 30}m wait</Text>
        </View>
      </View>
      <View style={styles.actions}>
        <TouchableOpacity style={styles.buyBtn} onPress={() => navigation.navigate('EventDetail', { event: item })}>
          <Text style={styles.buyBtnText}>Tickets</Text>
        </TouchableOpacity>
        <TouchableOpacity 
          style={styles.skipBtn} 
          onPress={() => navigation.navigate('SkipDiscovery')}
        >
          <Zap size={14} color="#FF00FF" fill="#FF00FF" />
          <Text style={styles.skipBtnText}>Skip</Text>
        </TouchableOpacity>
      </View>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <FlatList
        data={events}
        keyExtractor={item => item.id}
        renderItem={renderEvent}
        contentContainerStyle={{ paddingBottom: 40 }}
        ListHeaderComponent={
          <View>
            <TouchableOpacity 
              style={styles.promoCard}
              onPress={() => navigation.navigate('SkipDiscovery')}
              activeOpacity={0.9}
            >
              <View style={styles.promoContent}>
                <View style={styles.promoLabel}>
                  <Zap size={10} color="#00FFCC" fill="#00FFCC" />
                  <Text style={styles.promoLabelText}>TONIGHT</Text>
                </View>
                <Text style={styles.promoTitle}>Skip the Line</Text>
                <Text style={styles.promoSub}>Instant entry at SF's top venues</Text>
              </View>
              <View style={styles.promoAction}>
                 <ArrowRight size={24} color="#00FFCC" />
              </View>
            </TouchableOpacity>
            
            <Text style={styles.headerTitle}>Happening Tonight</Text>
          </View>
        }
        ListEmptyComponent={
          loading ? (
            <ActivityIndicator size="large" color="#00FFCC" style={{ marginTop: 40 }} />
          ) : (
            <Text style={styles.emptyText}>No events nearby</Text>
          )
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0A0A0A',
    paddingHorizontal: 16,
    paddingTop: 16,
  },
  headerTitle: {
    color: '#fff',
    fontSize: 24,
    fontWeight: '700',
    marginBottom: 20,
  },
  card: {
    backgroundColor: '#141414',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#2A2A2A',
  },
  eventName: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
  },
  venueName: {
    color: '#00FFCC',
    fontSize: 14,
    marginTop: 4,
  },
  detailsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginVertical: 12,
  },
  date: {
    color: '#A0A0A0',
    fontSize: 14,
  },
  price: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '500',
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
    marginTop: 8,
  },
  buyBtn: {
    flex: 2,
    backgroundColor: '#00FFCC',
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: 'center',
  },
  buyBtnText: {
    color: '#0A0A0A',
    fontWeight: '600',
    fontSize: 14,
  },
  emptyText: {
    color: '#A0A0A0',
    textAlign: 'center',
    marginTop: 40,
  },
  promoCard: {
    backgroundColor: '#111',
    borderRadius: 20,
    padding: 20,
    marginBottom: 30,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(0, 255, 204, 0.2)',
  },
  promoContent: {
    flex: 1,
  },
  promoLabel: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(0, 255, 204, 0.1)',
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    marginBottom: 8,
  },
  promoLabelText: {
    color: '#00FFCC',
    fontSize: 10,
    fontWeight: '900',
  },
  promoTitle: {
    color: '#fff',
    fontSize: 22,
    fontWeight: '900',
    fontStyle: 'italic',
  },
  promoSub: {
    color: '#A0A0A0',
    fontSize: 13,
    marginTop: 2,
  },
  promoAction: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(255,255,255,0.05)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  skipBtn: {
    flex: 1,
    backgroundColor: 'rgba(255, 0, 255, 0.05)',
    borderWidth: 1,
    borderColor: '#FF00FF',
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 6,
  },
  skipBtnText: {
    color: '#FF00FF',
    fontWeight: '600',
  },

});
