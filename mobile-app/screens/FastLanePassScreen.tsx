import React, { useEffect, useState } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  SafeAreaView, 
  TouchableOpacity, 
  ActivityIndicator,
  StatusBar,
  Dimensions
} from 'react-native';
import { Zap, X, ShieldAlert, Smartphone, Clock, SmartphoneIcon, QrCode } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';

const { width } = Dimensions.get('window');
const API_BASE_URL = 'http://localhost:3000'; // Development API

export default function FastLanePassScreen({ route, navigation }: any) {
  const { eventId, venueName, eventName, passId } = route.params;
  const [pass, setPass] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchPass();
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  }, []);

  const fetchPass = async () => {
    try {
      // If we have a passId, fetch real data, otherwise use route params for demo
      if (passId) {
        const res = await fetch(`${API_BASE_URL}/tickets/${passId}`);
        const data = await res.json();
        setPass(data);
      } else {
        // Fallback for demo
        setPass({
          id: passId || 'DEMO-SKIP-123',
          qrCode: `SKIP-${eventId}-DEMO`,
          status: 'ACTIVE',
          venueName: venueName || 'The Grand',
          eventName: eventName || 'Weekend Nights',
          customerName: 'Alex Rivera',
          type: 'FAST_LANE'
        });
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) return (
    <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
      <ActivityIndicator size="large" color="#00FFCC" />
    </View>
  );

  const isValid = pass?.status === 'ACTIVE' || pass?.status === 'VALID';
  const bgColor = isValid ? '#064e3b' : '#450a0a';

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: bgColor }]}>
      <StatusBar barStyle="light-content" />
      
      {/* Top Bar Feedback */}
      <View style={[styles.statusIndicator, { backgroundColor: isValid ? '#10b981' : '#f43f5e' }]} />

      <View style={styles.main}>
        {/* Pass Type Badge */}
        <View style={styles.typeBadge}>
          <Zap size={14} color="#00FFCC" fill="#00FFCC" />
          <Text style={styles.typeText}>FAST LANE PASS</Text>
        </View>

        {/* Venue Info */}
        <View style={styles.header}>
          <Text style={styles.venueTitle}>{pass?.venueName}</Text>
          <Text style={styles.eventSubtitle}>{pass?.eventName}</Text>
        </View>

        {/* QR Zone */}
        <View style={styles.qrContainer}>
          <View style={styles.qrShadow} />
          <View style={styles.qrInner}>
             {/* Note: QRCodeSVG requires size prop, react-native-svg-qrcode or similar is better for standard but SVG is fine here */}
             <View style={{ width: 220, height: 220, backgroundColor: '#fff', padding: 20, borderRadius: 30, justifyContent: 'center', alignItems: 'center' }}>
                <QrCode size={180} color="#000" strokeWidth={1.5} />
             </View>
          </View>
        </View>

        {/* Status Text */}
        <View style={styles.statusBox}>
          <Text style={[styles.statusTitle, { color: isValid ? '#10b981' : '#f43f5e' }]}>
            {isValid ? 'ENTRY VALID' : 'ALREADY USED'}
          </Text>
          <Text style={styles.statusSub}>PRESENT TO ENTRY STAFF</Text>
        </View>

        {/* User Details */}
        <View style={styles.detailsRow}>
           <View style={styles.detail}>
              <Text style={styles.detailLabel}>CUSTOMER</Text>
              <Text style={styles.detailValue}>{pass?.customerName}</Text>
           </View>
           <View style={styles.detailDivider} />
           <View style={styles.detail}>
              <Text style={styles.detailLabel}>PASS TYPE</Text>
              <Text style={[styles.detailValue, { color: '#00FFCC' }]}>FAST LANE</Text>
           </View>
        </View>
      </View>

      {/* Footer Instructions */}
      <View style={styles.footer}>
         <View style={styles.footerInstruction}>
            <SmartphoneIcon size={24} color="#fff" strokeWidth={1.5} />
            <View>
               <Text style={styles.footerMainText}>Full Screen Brightness</Text>
               <Text style={styles.footerSubText}>Keep this open for scanning at the door.</Text>
            </View>
         </View>
         <TouchableOpacity 
           onPress={() => navigation.goBack()}
           style={styles.closeBtn}
         >
           <Text style={styles.closeBtnText}>CLOSE PASS</Text>
         </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  statusIndicator: {
    height: 4,
    width: '100%',
  },
  main: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 30,
  },
  typeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(0,0,0,0.4)',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 99,
    borderWidth: 1,
    borderColor: 'rgba(0, 255, 204, 0.4)',
    marginBottom: 20,
  },
  typeText: {
    color: '#00FFCC',
    fontSize: 12,
    fontWeight: '900',
    letterSpacing: 2,
  },
  header: {
    alignItems: 'center',
    marginBottom: 40,
  },
  venueTitle: {
    color: '#fff',
    fontSize: 36,
    fontWeight: '900',
    textAlign: 'center',
    textTransform: 'uppercase',
    letterSpacing: -1,
  },
  eventSubtitle: {
    color: 'rgba(255,255,255,0.6)',
    fontSize: 16,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 2,
    marginTop: 4,
  },
  qrContainer: {
    position: 'relative',
    marginBottom: 40,
  },
  qrShadow: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: '#00FFCC',
    opacity: 0.2,
    borderRadius: 40,
    transform: [{ scale: 1.1 }],
  },
  qrInner: {
    backgroundColor: '#fff',
    padding: 20,
    borderRadius: 40,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 20 },
    shadowOpacity: 0.5,
    shadowRadius: 30,
    elevation: 20,
  },
  statusBox: {
    alignItems: 'center',
  },
  statusTitle: {
    fontSize: 32,
    fontWeight: '900',
    textTransform: 'uppercase',
  },
  statusSub: {
    color: 'rgba(255,255,255,0.4)',
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 2,
    marginTop: 4,
  },
  detailsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 40,
    backgroundColor: 'rgba(0,0,0,0.3)',
    borderRadius: 20,
    padding: 20,
    width: '100%',
  },
  detail: {
    flex: 1,
    alignItems: 'center',
  },
  detailDivider: {
    width: 1,
    height: 30,
    backgroundColor: 'rgba(255,255,255,0.1)',
  },
  detailLabel: {
    color: 'rgba(255,255,255,0.4)',
    fontSize: 10,
    fontWeight: '800',
    marginBottom: 4,
  },
  detailValue: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '800',
  },
  footer: {
    padding: 30,
    backgroundColor: 'rgba(0,0,0,0.5)',
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.05)',
  },
  footerInstruction: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 15,
    marginBottom: 20,
  },
  footerMainText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '800',
  },
  footerSubText: {
    color: 'rgba(255,255,255,0.4)',
    fontSize: 12,
    fontWeight: '500',
  },
  closeBtn: {
    backgroundColor: 'rgba(255,255,255,0.05)',
    height: 60,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  closeBtnText: {
    color: 'rgba(255,255,255,0.6)',
    fontSize: 14,
    fontWeight: '800',
    letterSpacing: 2,
  }
});
