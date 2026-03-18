import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, ActivityIndicator, Alert } from 'react-native';
import * as WebBrowser from 'expo-web-browser';
import { Zap, Clock, ShieldCheck, ArrowRight } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';

export default function EventDetailScreen({ route, navigation }: any) {
  const { event } = route.params;
  const [selectedTier, setSelectedTier] = useState<string | null>(event.ticketTiers?.[0]?.id || null);
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(false);

  const handleCheckout = async (isFastLane = false) => {
    if (!isFastLane && !selectedTier) {
      Alert.alert('Please select a ticket tier');
      return;
    }

    if (isFastLane) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    }
    
    setLoading(true);
    try {
      const endpoint = isFastLane ? '/fast-lane/purchase' : '/payments/create-checkout-session';
      const payload = isFastLane ? {
        eventId: event.id,
        userId: 'dev-user-123',
      } : {
        eventId: event.id,
        tierId: selectedTier,
        quantity: quantity,
        userId: 'dev-user-123', 
        successUrl: `https://nightflow.app/success`,
        cancelUrl: `https://nightflow.app/cancel`,
      };

      const res = await fetch(`http://localhost:3000${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      const data = await res.json();
      setLoading(false);

      if (data.url) {
        const result = await WebBrowser.openBrowserAsync(data.url);
        if (result.type === 'cancel' || result.type === 'dismiss') {
           navigation.navigate('Wallet');
        }
      } else if (isFastLane && data.passId) {
        // Direct success (simulated or non-stripe fallback)
        Alert.alert('Success!', 'Fast Lane Pass added to your wallet.');
        navigation.navigate('Wallet');
      } else {
        Alert.alert('Error', data.error || 'Failed to initialize checkout');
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

      {/* Fast Lane Upsell Card */}
      {event.fastLanePrice > 0 && (
        <View style={styles.section}>
          <TouchableOpacity 
            style={styles.upsellCard}
            onPress={() => handleCheckout(true)}
            activeOpacity={0.9}
          >
            <View style={styles.upsellContent}>
              <View style={styles.upsellHeader}>
                <View style={styles.upsellBadge}>
                  <Zap size={10} color="#00FFCC" fill="#00FFCC" />
                  <Text style={styles.upsellBadgeText}>FAST LANE</Text>
                </View>
                <View style={styles.telemetryTag}>
                   <Clock size={10} color="#A0A0A0" />
                   <Text style={styles.telemetryText}>{event.waitTimeMinutes || 30}m wait</Text>
                </View>
              </View>
              <Text style={styles.upsellTitle}>Skip the tonight's line</Text>
              <Text style={styles.upsellSub}>Guaranteed 5-min arrival entry</Text>
              
              <View style={styles.upsellBenefitRow}>
                 <ShieldCheck size={14} color="#00FFCC" />
                 <Text style={styles.benefitText}>Direct priority entrance</Text>
              </View>
            </View>
            <View style={styles.upsellAction}>
               <Text style={styles.upsellPrice}>${event.fastLanePrice}</Text>
               <Text style={styles.upsellActionText}>UPGRADE</Text>
            </View>
          </TouchableOpacity>
        </View>
      )}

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
          <TouchableOpacity 
            style={styles.checkoutBtn} 
            onPress={() => handleCheckout(false)} 
            disabled={loading}
          >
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
  },
  upsellCard: {
    backgroundColor: '#111',
    borderRadius: 20,
    padding: 20,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(0, 255, 204, 0.3)',
    shadowColor: '#00FFCC',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
  },
  upsellContent: {
    flex: 1,
  },
  upsellHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 8,
  },
  upsellBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(0, 255, 204, 0.1)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  upsellBadgeText: {
    color: '#00FFCC',
    fontSize: 10,
    fontWeight: '900',
  },
  telemetryTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  telemetryText: {
    color: '#A0A0A0',
    fontSize: 10,
    fontWeight: '700',
  },
  upsellTitle: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '800',
    fontStyle: 'italic',
  },
  upsellSub: {
    color: 'rgba(255,255,255,0.4)',
    fontSize: 12,
    fontWeight: '600',
    marginTop: 2,
  },
  upsellBenefitRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 12,
  },
  benefitText: {
    color: '#00FFCC',
    fontSize: 11,
    fontWeight: '700',
  },
  upsellAction: {
    alignItems: 'center',
    paddingLeft: 20,
    borderLeftWidth: 1,
    borderLeftColor: 'rgba(255,255,255,0.05)',
  },
  upsellPrice: {
    color: '#fff',
    fontSize: 22,
    fontWeight: '900',
  },
  upsellActionText: {
    color: '#00FFCC',
    fontSize: 10,
    fontWeight: '900',
    marginTop: 4,
  }
});
