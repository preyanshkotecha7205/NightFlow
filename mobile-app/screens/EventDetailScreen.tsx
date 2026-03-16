import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, ActivityIndicator, Alert } from 'react-native';
import * as WebBrowser from 'expo-web-browser';

export default function EventDetailScreen({ route, navigation }: any) {
  const { event } = route.params;
  const [selectedTier, setSelectedTier] = useState<string | null>(event.ticketTiers?.[0]?.id || null);
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(false);

  const handleCheckout = async () => {
    if (!selectedTier) {
      Alert.alert('Please select a ticket tier');
      return;
    }
    
    setLoading(true);
    try {
      // In a real app we'd fetch the userId from global state/context
      const payload = {
        eventId: event.id,
        tierId: selectedTier,
        quantity: quantity,
        userId: 'dev-user-123', 
        successUrl: `https://nightflow.app/success`, // Production deep link pattern
        cancelUrl: `https://nightflow.app/cancel`,
      };

      const res = await fetch('http://localhost:3000/payments/create-checkout-session', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload)
      });

      const data = await res.json();
      setLoading(false);

      if (data.url) {
        // Open Stripe Checkout in in-app browser
        const result = await WebBrowser.openBrowserAsync(data.url);
        if (result.type === 'cancel' || result.type === 'dismiss') {
           // User closed browser, maybe refetch wallet here just in case they bought it then closed it manually
           navigation.navigate('Wallet');
        }
      } else {
        Alert.alert('Checkout Initialization Failed', data.error);
      }
    } catch (error) {
       setLoading(false);
       Alert.alert('Network Error', 'Could not reach checkout services.');
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ paddingBottom: 40 }}>
      {/* Hero Section */}
      <View style={styles.hero}>
        <Text style={styles.title}>{event.name}</Text>
        <Text style={styles.venue}>{event.venue?.name || 'Secret Location'} • {event.city || event.venue?.city || 'TBA'}</Text>
        <Text style={styles.date}>{new Date(event.date).toLocaleString([], { dateStyle: 'long', timeStyle: 'short' })}</Text>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>About</Text>
        <Text style={styles.description}>{event.description || 'Get ready for an unforgettable night.'}</Text>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Select Tickets</Text>
        {event.ticketTiers?.map((tier: any) => (
          <TouchableOpacity 
            key={tier.id} 
            style={[styles.tierCard, selectedTier === tier.id && styles.tierCardSelected]}
            onPress={() => setSelectedTier(tier.id)}
          >
            <View>
              <Text style={styles.tierName}>{tier.name}</Text>
              <Text style={styles.tierStatus}>{tier.quantity > 0 ? `${tier.quantity} remaining` : 'SOLD OUT'}</Text>
            </View>
            <Text style={styles.tierPrice}>${tier.price}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <View style={styles.checkoutFooter}>
          <View style={styles.quantityContainer}>
              <TouchableOpacity onPress={() => setQuantity(Math.max(1, quantity - 1))} style={styles.qBtn}><Text style={styles.qText}>-</Text></TouchableOpacity>
              <Text style={styles.qVal}>{quantity}</Text>
              <TouchableOpacity onPress={() => setQuantity(Math.min(10, quantity + 1))} style={styles.qBtn}><Text style={styles.qText}>+</Text></TouchableOpacity>
          </View>
          <TouchableOpacity style={styles.checkoutBtn} onPress={handleCheckout} disabled={loading}>
            {loading ? <ActivityIndicator color="#0A0A0A" /> : <Text style={styles.checkoutText}>Checkout</Text>}
          </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0A0A0A',
  },
  hero: {
    padding: 24,
    backgroundColor: '#141414',
    borderBottomWidth: 1,
    borderBottomColor: '#2A2A2A',
    marginBottom: 24,
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    color: '#fff',
    marginBottom: 8,
  },
  venue: {
    fontSize: 16,
    color: '#00FFCC',
    fontWeight: '600',
    marginBottom: 4,
  },
  date: {
    fontSize: 14,
    color: '#A0A0A0',
  },
  section: {
    paddingHorizontal: 24,
    marginBottom: 32,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#fff',
    marginBottom: 16,
  },
  description: {
    fontSize: 16,
    color: '#D0D0D0',
    lineHeight: 24,
  },
  tierCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#1A1A1A',
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#2A2A2A',
    marginBottom: 12,
  },
  tierCardSelected: {
    borderColor: '#FF00FF',
    backgroundColor: 'rgba(255, 0, 255, 0.05)',
  },
  tierName: {
    fontSize: 16,
    fontWeight: '700',
    color: '#fff',
    marginBottom: 4,
  },
  tierStatus: {
    fontSize: 12,
    color: '#A0A0A0',
  },
  tierPrice: {
    fontSize: 20,
    fontWeight: '800',
    color: '#00FFCC',
  },
  checkoutFooter: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: 24,
      paddingTop: 16,
      borderTopWidth: 1,
      borderTopColor: '#2A2A2A',
      gap: 16,
  },
  quantityContainer: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: '#1A1A1A',
      borderRadius: 8,
      borderWidth: 1,
      borderColor: '#2A2A2A',
  },
  qBtn: {
      paddingHorizontal: 16,
      paddingVertical: 12,
  },
  qText: {
      color: '#fff',
      fontSize: 18,
      fontWeight: '600'
  },
  qVal: {
      color: '#fff',
      fontSize: 18,
      fontWeight: '700',
      minWidth: 20,
      textAlign: 'center'
  },
  checkoutBtn: {
      flex: 1,
      backgroundColor: '#00FFCC',
      paddingVertical: 16,
      borderRadius: 12,
      alignItems: 'center',
      justifyContent: 'center'
  },
  checkoutText: {
      color: '#0A0A0A',
      fontSize: 16,
      fontWeight: '700'
  }
});
