import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator } from 'react-native';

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
    <TouchableOpacity style={styles.card}>
      <View style={{ marginBottom: 8 }}>
        <Text style={styles.eventName}>{item.name}</Text>
        <Text style={styles.venueName}>{item.venue?.name || 'Local Venue'}</Text>
      </View>
      <View style={styles.detailsRow}>
        <Text style={styles.date}>{new Date(item.date).toLocaleDateString()}</Text>
        <Text style={styles.price}>from ${item.ticketTiers?.[0]?.price || 20}</Text>
      </View>
      <View style={styles.actions}>
        <TouchableOpacity style={styles.buyBtn} onPress={() => navigation.navigate('EventDetail', { event: item })}>
          <Text style={styles.buyBtnText}>Get Tickets</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.skipBtn} onPress={() => navigation.navigate('EventDetail', { event: item })}>
          <Text style={styles.skipBtnText}>Pass</Text>
        </TouchableOpacity>
      </View>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <Text style={styles.headerTitle}>Happening Tonight</Text>
      {loading ? (
        <ActivityIndicator size="large" color="#00FFCC" style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={events}
          keyExtractor={item => item.id}
          renderItem={renderEvent}
          contentContainerStyle={{ paddingBottom: 20 }}
          ListEmptyComponent={<Text style={styles.emptyText}>No events nearby</Text>}
        />
      )}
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
  skipBtn: {
    flex: 1,
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: '#FF00FF',
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: 'center',
  },
  skipBtnText: {
    color: '#FF00FF',
    fontWeight: '600',
  },
  emptyText: {
    color: '#A0A0A0',
    textAlign: 'center',
    marginTop: 40,
  }
});
