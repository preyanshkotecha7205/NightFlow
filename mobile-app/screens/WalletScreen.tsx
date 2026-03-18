import React, { useEffect, useState } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  FlatList, 
  TouchableOpacity, 
  ActivityIndicator,
  SafeAreaView,
  StatusBar
} from 'react-native';
import { Zap, Ticket, Clock, ArrowRight, QrCode } from 'lucide-react-native';

const API_BASE_URL = 'http://localhost:3000';
const DEMO_USER_ID = 'user-123'; // Placeholder for demo

export default function WalletScreen({ navigation }: any) {
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAssets();
  }, []);

  const fetchAssets = async () => {
    try {
      const [ticketsRes, passesRes] = await Promise.all([
        fetch(`${API_BASE_URL}/tickets/my-tickets/${DEMO_USER_ID}`),
        fetch(`${API_BASE_URL}/line-skip/my-passes/${DEMO_USER_ID}`)
      ]);

      const tickets = await ticketsRes.json();
      const passes = await passesRes.json();

      // Normalize items for the list
      const normalizedTickets = (tickets || []).map((t: any) => ({
        ...t,
        type: 'TICKET',
        title: t.tier?.event?.name || 'Event Ticket',
        subtitle: t.tier?.name || 'Standard Entry',
        venue: t.tier?.event?.venue?.name || 'Venue',
      }));

      const normalizedPasses = (passes || []).map((p: any) => ({
        ...p,
        type: 'FAST_LANE',
        title: p.event?.name || 'Fast Lane Pass',
        subtitle: 'SKIP THE LINE',
        venue: p.venue?.name || 'Venue',
      }));

      // Sort by creation or date
      const allItems = [...normalizedPasses, ...normalizedTickets];
      setItems(allItems);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const renderItem = ({ item }: { item: any }) => {
    const isFastLane = item.type === 'FAST_LANE';
    
    return (
      <TouchableOpacity 
        style={[styles.card, isFastLane && styles.fastLaneCard]}
        onPress={() => {
           if (isFastLane) {
             navigation.navigate('FastLanePass', { 
               passId: item.id,
               venueName: item.venue,
               eventName: item.title 
             });
           }
        }}
        activeOpacity={0.8}
      >
        <View style={styles.cardHeader}>
          <View style={[styles.typeBadge, isFastLane ? styles.fastLaneBadge : styles.ticketBadge]}>
            {isFastLane ? <Zap size={12} color="#00FFCC" fill="#00FFCC" /> : <Ticket size={12} color="#A0A0A0" />}
            <Text style={[styles.typeText, isFastLane ? styles.fastLaneTypeText : styles.ticketTypeText]}>
              {item.type}
            </Text>
          </View>
          <View style={[styles.statusBadge, item.status === 'ACTIVE' ? styles.activeStatus : styles.usedStatus]}>
             <Text style={styles.statusText}>{item.status || 'VALID'}</Text>
          </View>
        </View>

        <Text style={styles.title}>{item.title}</Text>
        <Text style={styles.venue}>{item.venue}</Text>
        
        <View style={styles.footer}>
           <Text style={[styles.subtitle, isFastLane && { color: '#00FFCC', fontWeight: 'bold' }]}>
             {item.subtitle}
           </Text>
           <View style={styles.qrIcon}>
              <QrCode size={18} color={isFastLane ? '#00FFCC' : '#666'} />
           </View>
        </View>

        {isFastLane && <View style={styles.accentBorder} />}
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" />
      <View style={styles.header}>
        <Text style={styles.headerTitle}>My Wallet</Text>
        <Text style={styles.headerSubtitle}>{items.length} ACTIVE ASSETS</Text>
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color="#00FFCC" />
        </View>
      ) : (
        <FlatList
          data={items}
          keyExtractor={(item, index) => item.id || index.toString()}
          renderItem={renderItem}
          contentContainerStyle={styles.listContent}
          ListEmptyComponent={
            <Text style={styles.emptyText}>You don't have any tickets or passes yet.</Text>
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
    padding: 20,
    paddingBottom: 10,
  },
  headerTitle: {
    color: '#fff',
    fontSize: 28,
    fontWeight: '800',
  },
  headerSubtitle: {
    color: 'rgba(255,255,255,0.4)',
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1.5,
    marginTop: 4,
  },
  listContent: {
    padding: 20,
    paddingBottom: 40,
  },
  card: {
    backgroundColor: '#111',
    borderRadius: 20,
    padding: 20,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.05)',
    position: 'relative',
    overflow: 'hidden',
  },
  fastLaneCard: {
    backgroundColor: '#06221d',
    borderColor: 'rgba(0, 255, 204, 0.2)',
  },
  accentBorder: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: 4,
    height: '100%',
    backgroundColor: '#00FFCC',
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  typeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  ticketBadge: {
    backgroundColor: 'rgba(255,255,255,0.05)',
  },
  fastLaneBadge: {
    backgroundColor: 'rgba(0, 255, 204, 0.1)',
  },
  typeText: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1,
  },
  ticketTypeText: {
    color: 'rgba(255,255,255,0.5)',
  },
  fastLaneTypeText: {
    color: '#00FFCC',
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  activeStatus: {
    backgroundColor: 'rgba(16, 185, 129, 0.1)',
  },
  usedStatus: {
    backgroundColor: 'rgba(255,255,255,0.05)',
  },
  statusText: {
    color: '#10b981',
    fontSize: 10,
    fontWeight: '800',
  },
  title: {
    color: '#fff',
    fontSize: 20,
    fontWeight: '800',
  },
  venue: {
    color: 'rgba(255,255,255,0.4)',
    fontSize: 14,
    fontWeight: '600',
    marginTop: 2,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 20,
    paddingTop: 15,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.05)',
  },
  subtitle: {
    color: 'rgba(255,255,255,0.5)',
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  qrIcon: {
    width: 32,
    height: 32,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyText: {
    color: 'rgba(255,255,255,0.3)',
    textAlign: 'center',
    marginTop: 60,
    fontSize: 14,
    fontWeight: '600',
  }
});
