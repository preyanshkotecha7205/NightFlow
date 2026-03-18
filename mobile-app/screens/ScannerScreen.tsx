import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, TextInput, Alert, Vibration } from 'react-native';
import { Camera, QrCode, X, Check, AlertTriangle } from 'lucide-react-native';

const API_BASE_URL = 'https://nightflow-api.vercel.app';

export default function ScannerScreen() {
  const [qrInput, setQrInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);

  const handleScan = async (code = qrInput) => {
    if (!code.trim()) return;
    setLoading(true);
    setResult(null);

    try {
      const res = await fetch(`${API_BASE_URL}/tickets/scan`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ qrCode: code.trim() }),
      });
      
      const data = await res.json();
      
      if (!res.ok) {
        setResult({ success: false, message: data.error || 'Invalid Code' });
        Vibration.vibrate([0, 500]);
      } else {
        setResult(data);
        Vibration.vibrate([0, 100]);
      }
    } catch (err) {
      Alert.alert('Error', 'Failed to connect to scanner service');
    } finally {
      setLoading(false);
    }
  };

  const reset = () => {
    setResult(null);
    setQrInput('');
  }

  if (result) {
    const isSuccess = result.success !== false;
    const isFastLane = result.type === 'FAST_LANE' || result.passType === 'FAST_LANE';
    const customer = result.ticket?.user?.name || result.pass?.user?.name || 'Guest';
    const eventName = result.ticket?.tier?.event?.name || result.pass?.event?.name || '';
    
    const bgColor = !isSuccess ? '#450a0a' : 
                   isFastLane ? '#064e3b' : 
                   '#111';

    return (
      <View style={[styles.container, { backgroundColor: bgColor }]}>
        <View style={styles.resultContainer}>
          <View style={[styles.iconLarge, { backgroundColor: !isSuccess ? '#dc2626' : isFastLane ? '#059669' : '#333' }]}>
            {isSuccess ? <Check color="#fff" size={60} /> : <X color="#fff" size={60} />}
          </View>
          
          <View style={{ alignItems: 'center', marginBottom: 30 }}>
            <Text style={[styles.resultTitle, isFastLane && { color: '#00FFCC', fontSize: 32 }]}>
              {isFastLane ? 'FAST LANE' : !isSuccess ? 'DENIED' : 'VALID ENTRY'}
            </Text>
            {isSuccess && <Text style={{ color: '#00FFCC', fontWeight: '900', letterSpacing: 2 }}>{isFastLane ? 'SKIP THE LINE ✅' : 'TICKET VALID ✅'}</Text>}
            {!isSuccess && <Text style={{ color: '#ef4444', fontWeight: '900' }}>{result.message || 'INVALID QR'}</Text>}
          </View>
          
          {isSuccess && (
            <View style={styles.detailsBox}>
              <DetailRow label="Customer" value={customer} />
              <DetailRow label="Access Type" value={isFastLane ? '⚡ FAST LANE' : '🎫 STANDARD'} />
              {eventName ? <DetailRow label="Event" value={eventName} /> : null}
            </View>
          )}

          <TouchableOpacity style={styles.scanNextBtn} onPress={reset}>
            <Text style={styles.scanNextText}>SCAN NEXT</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Mock Camera View */}
      <View style={styles.cameraPlaceholder}>
        <View style={styles.viewfinder}>
          <QrCode color="#00FFCC" size={120} opacity={0.3} strokeWidth={1} />
        </View>
        <Text style={styles.hint}>Align QR Code within the frame</Text>
      </View>

      <View style={styles.controls}>
        <TextInput
          style={styles.input}
          placeholder="Manual Entry / Scan ID..."
          placeholderTextColor="#666"
          value={qrInput}
          onChangeText={setQrInput}
          autoCapitalize="characters"
        />
        <TouchableOpacity 
          style={[styles.verifyBtn, !qrInput && styles.verifyBtnDisabled]} 
          onPress={() => handleScan()}
          disabled={loading || !qrInput}
        >
          <Text style={styles.verifyBtnText}>{loading ? 'Verifying...' : 'Manual Verify'}</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const DetailRow = ({ label, value }: any) => (
  <View style={styles.detailRow}>
    <Text style={styles.detailLabel}>{label}</Text>
    <Text style={styles.detailValue}>{value}</Text>
  </View>
);

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  cameraPlaceholder: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#111',
  },
  viewfinder: {
    width: 250,
    height: 250,
    borderWidth: 2,
    borderColor: 'rgba(0, 255, 204, 0.4)',
    borderRadius: 40,
    justifyContent: 'center',
    alignItems: 'center',
    borderStyle: 'dashed',
  },
  hint: {
    color: '#666',
    marginTop: 24,
    fontWeight: '600',
    fontSize: 14,
  },
  controls: {
    padding: 30,
    backgroundColor: '#0A0A0A',
    borderTopWidth: 1,
    borderTopColor: '#222',
  },
  input: {
    backgroundColor: '#141414',
    color: '#fff',
    padding: 16,
    borderRadius: 12,
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#333',
    textAlign: 'center',
  },
  verifyBtn: {
    backgroundColor: '#00FFCC',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  verifyBtnDisabled: {
    backgroundColor: '#004a3b',
  },
  verifyBtnText: {
    color: '#000',
    fontWeight: '800',
    fontSize: 16,
    textTransform: 'uppercase',
  },
  resultContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 30,
  },
  iconLarge: {
    width: 120,
    height: 120,
    borderRadius: 60,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 30,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
  },
  resultTitle: {
    fontSize: 24,
    fontWeight: '900',
    color: '#fff',
    textAlign: 'center',
    textTransform: 'uppercase',
    marginBottom: 30,
  },
  detailsBox: {
    width: '100%',
    backgroundColor: 'rgba(0,0,0,0.3)',
    borderRadius: 20,
    padding: 20,
    marginBottom: 40,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.05)',
  },
  detailLabel: {
    color: 'rgba(255,255,255,0.6)',
    fontWeight: '600',
  },
  detailValue: {
    color: '#fff',
    fontWeight: '800',
  },
  scanNextBtn: {
    backgroundColor: '#fff',
    paddingVertical: 18,
    paddingHorizontal: 40,
    borderRadius: 99,
  },
  scanNextText: {
    color: '#000',
    fontWeight: '900',
    fontSize: 16,
  },
});
