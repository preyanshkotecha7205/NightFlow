import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

export default function WalletScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.headerTitle}>My Wallet</Text>
      
      <View style={styles.ticketCard}>
        <View style={styles.ticketHeader}>
          <Text style={styles.ticketType}>SKIP-THE-LINE</Text>
          <Text style={styles.ticketStatus}>VALID</Text>
        </View>
        <Text style={styles.eventName}>Neon Nights</Text>
        <Text style={styles.venueName}>Club Axis</Text>
        
        <View style={styles.qrContainer}>
          {/* Real app would use react-native-qrcode-svg here */}
          <View style={styles.mockQrCode}>
            <Text style={{color: '#0A0A0A', fontWeight: 'bold'}}>MOCK QR</Text>
          </View>
        </View>
      </View>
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
  ticketCard: {
    backgroundColor: '#141414',
    borderRadius: 16,
    padding: 24,
    borderWidth: 1,
    borderColor: '#00FFCC',
    alignItems: 'center',
    shadowColor: '#00FFCC',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 10,
  },
  ticketHeader: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  ticketType: {
    color: '#00FFCC',
    fontWeight: '700',
    letterSpacing: 1,
  },
  ticketStatus: {
    color: '#fff',
    backgroundColor: '#2A2A2A',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
    fontSize: 12,
    overflow: 'hidden',
  },
  eventName: {
    color: '#fff',
    fontSize: 22,
    fontWeight: '700',
    marginBottom: 4,
  },
  venueName: {
    color: '#A0A0A0',
    fontSize: 16,
    marginBottom: 32,
  },
  qrContainer: {
    backgroundColor: '#fff',
    padding: 16,
    borderRadius: 12,
  },
  mockQrCode: {
    width: 200,
    height: 200,
    backgroundColor: '#E0E0E0',
    alignItems: 'center',
    justifyContent: 'center',
  }
});
