import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Image, ScrollView } from 'react-native';
import { LayoutDashboard, ScanLine, Smartphone, ArrowRight } from 'lucide-react-native';

interface ModeSelectionScreenProps {
  onSelectMode: (mode: 'CONSUMER' | 'DASHBOARD' | 'SCANNER') => void;
}

export default function ModeSelectionScreen({ onSelectMode }: ModeSelectionScreenProps) {
  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Text style={styles.title}>Nightflow Suite</Text>
        <Text style={styles.subtitle}>Select an app to continue</Text>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Business Apps</Text>
        
        <TouchableOpacity 
          style={styles.card} 
          onPress={() => onSelectMode('DASHBOARD')}
        >
          <View style={[styles.iconContainer, { backgroundColor: '#141414', borderColor: '#2A2A2A' }]}>
            <LayoutDashboard color="#00FFCC" size={32} />
          </View>
          <View style={styles.cardContent}>
            <Text style={styles.cardTitle}>Venue Dashboard</Text>
            <Text style={styles.cardDesc}>Grow your venue's revenue</Text>
          </View>
          <View style={styles.getButton}>
            <Text style={styles.getButtonText}>Open</Text>
          </View>
        </TouchableOpacity>

        <TouchableOpacity 
          style={styles.card} 
          onPress={() => onSelectMode('SCANNER')}
        >
          <View style={[styles.iconContainer, { backgroundColor: '#0A0A0A', borderColor: '#1A1A1A' }]}>
            <ScanLine color="#818cf8" size={32} />
          </View>
          <View style={styles.cardContent}>
            <Text style={styles.cardTitle}>LineLeap Scanner</Text>
            <Text style={styles.cardDesc}>Scan Nightflow Passes</Text>
          </View>
          <View style={styles.getButton}>
            <Text style={styles.getButtonText}>Open</Text>
          </View>
        </TouchableOpacity>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Consumer Apps</Text>
        
        <TouchableOpacity 
          style={styles.card} 
          onPress={() => onSelectMode('CONSUMER')}
        >
          <View style={[styles.iconContainer, { backgroundColor: '#00FFCC' }]}>
            <Smartphone color="#000" size={32} />
          </View>
          <View style={styles.cardContent}>
            <Text style={styles.cardTitle}>Nightflow</Text>
            <Text style={styles.cardDesc}>Fun, Faster with Nightflow</Text>
          </View>
          <View style={styles.getButton}>
            <Text style={styles.getButtonText}>Open</Text>
          </View>
        </TouchableOpacity>
      </View>

      <View style={styles.footer}>
        <Text style={styles.footerText}>Logged in as venue@nightflow.app</Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  content: {
    padding: 24,
    paddingTop: 60,
  },
  header: {
    marginBottom: 40,
  },
  title: {
    fontSize: 34,
    fontWeight: '900',
    color: '#fff',
    letterSpacing: -1,
  },
  subtitle: {
    fontSize: 17,
    color: '#A0A0A0',
    marginTop: 4,
  },
  section: {
    marginBottom: 32,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#666',
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 16,
    marginLeft: 4,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#000',
    paddingVertical: 12,
    borderBottomWidth: 0.5,
    borderBottomColor: '#222',
  },
  iconContainer: {
    width: 64,
    height: 64,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
  },
  cardContent: {
    flex: 1,
    marginLeft: 16,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#fff',
  },
  cardDesc: {
    fontSize: 14,
    color: '#666',
    marginTop: 2,
  },
  getButton: {
    backgroundColor: '#1C1C1E',
    paddingHorizontal: 20,
    paddingVertical: 6,
    borderRadius: 16,
  },
  getButtonText: {
    color: '#007AFF',
    fontWeight: '700',
    fontSize: 15,
  },
  footer: {
    marginTop: 'auto',
    alignItems: 'center',
    paddingTop: 40,
  },
  footerText: {
    color: '#444',
    fontSize: 12,
  }
});
