import { useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import {
  Alert,
  Modal,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  ActivityIndicator,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Image } from 'expo-image';
import { Svg, Circle } from 'react-native-svg';
import {
  Calendar,
  CheckSquare,
  ChevronDown,
  ChevronUp,
  Lightbulb,
  Luggage,
  MapPin,
  RefreshCw,
  Sparkles,
  Square,
  Tag,
} from 'lucide-react-native';
import KeyboardAvoidingAnimatedView from '@/components/KeyboardAvoidingAnimatedView';

const TRIP_TYPES = [
  'Beach Vacation',
  'City Break',
  'Business Trip',
  'Winter Getaway',
  'Adventure / Hiking',
  'Wedding / Event',
  'Road Trip',
  'Backpacking',
];

const CATEGORY_COLORS: Record<string, { bg: string; text: string; dot: string }> = {
  Tops: { bg: '#EFF6FF', text: '#2563EB', dot: '#60A5FA' },
  Bottoms: { bg: '#F5F3FF', text: '#7C3AED', dot: '#A78BFA' },
  Shoes: { bg: '#FFFBEB', text: '#D97706', dot: '#FCD34D' },
  Outerwear: { bg: '#F0FDF4', text: '#059669', dot: '#34D399' },
  Accessories: { bg: '#FFF1F2', text: '#E11D48', dot: '#FB7185' },
};

type PackingItem = {
  itemId: number;
  reason: string;
  item: {
    id: number;
    sub_category: string;
    color: string;
    brand: string | null;
    image_url: string;
  };
};
type PackingCategory = { name: string; items: PackingItem[] };
type PackingList = {
  tripSummary: string;
  totalItems: number;
  categories: PackingCategory[];
  packingTips: string[];
};

export default function PackingScreen() {
  const insets = useSafeAreaInsets();
  const [step, setStep] = useState<'form' | 'result'>('form');
  const [destination, setDestination] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [tripType, setTripType] = useState('');
  const [activities, setActivities] = useState('');
  const [weatherNote, setWeatherNote] = useState('');
  const [generating, setGenerating] = useState(false);
  const [packingList, setPackingList] = useState<PackingList | null>(null);
  const [checkedItems, setCheckedItems] = useState<Set<number>>(new Set());
  const [expandedCats, setExpandedCats] = useState<Set<string>>(new Set());
  const [showTripPicker, setShowTripPicker] = useState(false);
  const [showTips, setShowTips] = useState(true);

  const handleGenerate = async () => {
    if (!destination || !startDate || !endDate || !tripType) {
      Alert.alert('Missing Info', 'Please fill in destination, dates, and trip type.');
      return;
    }
    try {
      setGenerating(true);
      const res = await fetch('/api/packing/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          destination,
          startDate,
          endDate,
          tripType,
          activities,
          weatherNote,
        }),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || 'Failed to generate packing list');
      }
      const data: PackingList = await res.json();
      setPackingList(data);
      setCheckedItems(new Set());
      setExpandedCats(new Set(data.categories.map((c) => c.name)));
      setStep('result');
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Could not generate packing list. Try again.');
    } finally {
      setGenerating(false);
    }
  };

  const toggleCheck = (id: number) => {
    setCheckedItems((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  const toggleCat = (name: string) => {
    setExpandedCats((prev) => {
      const next = new Set(prev);
      next.has(name) ? next.delete(name) : next.add(name);
      return next;
    });
  };

  const totalItems = packingList?.categories.reduce((a, c) => a + c.items.length, 0) ?? 0;
  const packed = checkedItems.size;
  const pct = totalItems > 0 ? Math.round((packed / totalItems) * 100) : 0;
  const circleR = 20;
  const circumference = 2 * Math.PI * circleR;
  const strokeDash = circumference - (pct / 100) * circumference;

  if (step === 'result' && packingList) {
    return (
      <View style={{ flex: 1, backgroundColor: '#fff', paddingTop: insets.top }}>
        <StatusBar style="dark" />
        {/* Result Header */}
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            padding: 20,
            paddingBottom: 12,
            gap: 12,
          }}
        >
          <TouchableOpacity
            onPress={() => setStep('form')}
            style={{
              backgroundColor: '#F3F4F6',
              borderRadius: 12,
              paddingHorizontal: 12,
              paddingVertical: 8,
            }}
          >
            <Text style={{ fontWeight: '700', fontSize: 13, color: '#374151' }}>← Edit</Text>
          </TouchableOpacity>
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 20, fontWeight: '900' }} numberOfLines={1}>
              {destination}
            </Text>
            <Text style={{ color: '#9CA3AF', fontSize: 12 }}>{tripType}</Text>
          </View>
          {/* Progress Ring */}
          <View style={{ alignItems: 'center' }}>
            <View style={{ width: 52, height: 52 }}>
              <Svg width={52} height={52} viewBox="0 0 52 52">
                <Circle cx="26" cy="26" r={circleR} fill="none" stroke="#F3F4F6" strokeWidth={4} />
                <Circle
                  cx="26"
                  cy="26"
                  r={circleR}
                  fill="none"
                  stroke={pct === 100 ? '#22C55E' : '#000'}
                  strokeWidth={4}
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDash}
                  strokeLinecap="round"
                  rotation={-90}
                  origin="26, 26"
                />
              </Svg>
              <View
                style={{
                  position: 'absolute',
                  inset: 0,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Text
                  style={{
                    fontSize: 11,
                    fontWeight: '800',
                    color: pct === 100 ? '#22C55E' : '#000',
                  }}
                >
                  {pct}%
                </Text>
              </View>
            </View>
            <Text style={{ fontSize: 10, color: '#9CA3AF', fontWeight: '600', marginTop: 2 }}>
              {packed}/{totalItems}
            </Text>
          </View>
        </View>

        <ScrollView
          contentContainerStyle={{
            paddingHorizontal: 16,
            paddingBottom: insets.bottom + 20,
            gap: 12,
          }}
        >
          {/* Summary */}
          <View style={{ backgroundColor: '#000', borderRadius: 18, padding: 16 }}>
            <Text style={{ color: 'rgba(255,255,255,0.6)', fontSize: 12, marginBottom: 6 }}>
              {packingList.tripSummary}
            </Text>
            <View
              style={{
                flexDirection: 'row',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <Text style={{ color: 'rgba(255,255,255,0.8)', fontWeight: '600', fontSize: 13 }}>
                {startDate} → {endDate}
              </Text>
              <View
                style={{
                  backgroundColor: 'rgba(255,255,255,0.15)',
                  borderRadius: 12,
                  paddingHorizontal: 10,
                  paddingVertical: 4,
                }}
              >
                <Text style={{ color: '#fff', fontSize: 13, fontWeight: '800' }}>
                  {packingList.totalItems} items
                </Text>
              </View>
            </View>
          </View>

          {pct === 100 && (
            <View
              style={{
                backgroundColor: '#DCFCE7',
                borderRadius: 16,
                padding: 16,
                alignItems: 'center',
              }}
            >
              <Text style={{ fontSize: 22 }}>🎉</Text>
              <Text style={{ fontWeight: '800', color: '#15803D', fontSize: 16, marginTop: 4 }}>
                All packed! Have a great trip!
              </Text>
            </View>
          )}

          {/* Tips */}
          {packingList.packingTips?.length > 0 && (
            <View style={{ backgroundColor: '#FFFBEB', borderRadius: 16, padding: 16 }}>
              <TouchableOpacity
                onPress={() => setShowTips(!showTips)}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 8,
                  marginBottom: showTips ? 12 : 0,
                }}
              >
                <Lightbulb color="#D97706" size={18} />
                <Text style={{ fontWeight: '700', color: '#92400E', fontSize: 14, flex: 1 }}>
                  AI Packing Tips
                </Text>
                {showTips ? (
                  <ChevronUp color="#D97706" size={16} />
                ) : (
                  <ChevronDown color="#D97706" size={16} />
                )}
              </TouchableOpacity>
              {showTips && (
                <View style={{ gap: 8 }}>
                  {packingList.packingTips.map((tip, i) => (
                    <View
                      key={i}
                      style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-start' }}
                    >
                      <View
                        style={{
                          width: 22,
                          height: 22,
                          borderRadius: 11,
                          backgroundColor: '#FDE68A',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0,
                          marginTop: 1,
                        }}
                      >
                        <Text style={{ fontSize: 11, fontWeight: '800', color: '#92400E' }}>
                          {i + 1}
                        </Text>
                      </View>
                      <Text style={{ color: '#78350F', fontSize: 13, lineHeight: 18, flex: 1 }}>
                        {tip}
                      </Text>
                    </View>
                  ))}
                </View>
              )}
            </View>
          )}

          {/* Categories */}
          {packingList.categories.map((cat) => {
            const isOpen = expandedCats.has(cat.name);
            const colors = CATEGORY_COLORS[cat.name] ?? {
              bg: '#F3F4F6',
              text: '#6B7280',
              dot: '#9CA3AF',
            };
            const catPacked = cat.items.filter((e) => checkedItems.has(e.itemId)).length;
            return (
              <View
                key={cat.name}
                style={{
                  borderWidth: 1.5,
                  borderColor: '#E5E7EB',
                  borderRadius: 18,
                  overflow: 'hidden',
                }}
              >
                <TouchableOpacity
                  onPress={() => toggleCat(cat.name)}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    padding: 16,
                    gap: 10,
                    backgroundColor: '#fff',
                  }}
                >
                  <View
                    style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: colors.dot }}
                  />
                  <Text style={{ flex: 1, fontWeight: '700', fontSize: 15, color: '#111' }}>
                    {cat.name}
                  </Text>
                  <View
                    style={{
                      backgroundColor: colors.bg,
                      paddingHorizontal: 10,
                      paddingVertical: 4,
                      borderRadius: 20,
                    }}
                  >
                    <Text style={{ color: colors.text, fontWeight: '700', fontSize: 12 }}>
                      {catPacked}/{cat.items.length}
                    </Text>
                  </View>
                  {isOpen ? (
                    <ChevronUp color="#9CA3AF" size={18} />
                  ) : (
                    <ChevronDown color="#9CA3AF" size={18} />
                  )}
                </TouchableOpacity>
                {isOpen && (
                  <View
                    style={{
                      paddingHorizontal: 16,
                      paddingBottom: 12,
                      backgroundColor: '#FAFAFA',
                      gap: 10,
                      borderTopWidth: 1,
                      borderTopColor: '#F3F4F6',
                      paddingTop: 10,
                    }}
                  >
                    {cat.items.map((entry) => {
                      const isPacked = checkedItems.has(entry.itemId);
                      return (
                        <TouchableOpacity
                          key={entry.itemId}
                          onPress={() => toggleCheck(entry.itemId)}
                          style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}
                        >
                          {isPacked ? (
                            <CheckSquare color="#22C55E" size={22} />
                          ) : (
                            <Square color="#D1D5DB" size={22} />
                          )}
                          <View
                            style={{
                              width: 52,
                              height: 64,
                              borderRadius: 10,
                              overflow: 'hidden',
                              backgroundColor: '#E5E7EB',
                              flexShrink: 0,
                            }}
                          >
                            <Image
                              source={{ uri: entry.item.image_url }}
                              style={{ width: '100%', height: '100%' }}
                              contentFit="cover"
                            />
                          </View>
                          <View style={{ flex: 1 }}>
                            <Text
                              style={{
                                fontWeight: '600',
                                fontSize: 14,
                                color: isPacked ? '#9CA3AF' : '#111',
                                textDecorationLine: isPacked ? 'line-through' : 'none',
                              }}
                              numberOfLines={1}
                            >
                              {entry.item.color} {entry.item.sub_category}
                              {entry.item.brand ? ` · ${entry.item.brand}` : ''}
                            </Text>
                            <Text
                              style={{
                                color: '#9CA3AF',
                                fontSize: 12,
                                marginTop: 2,
                                lineHeight: 16,
                              }}
                              numberOfLines={2}
                            >
                              {entry.reason}
                            </Text>
                          </View>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                )}
              </View>
            );
          })}

          <TouchableOpacity
            onPress={() => {
              setStep('form');
            }}
            style={{
              borderWidth: 1.5,
              borderColor: '#E5E7EB',
              borderRadius: 16,
              height: 50,
              alignItems: 'center',
              justifyContent: 'center',
              flexDirection: 'row',
              gap: 8,
              marginTop: 4,
            }}
          >
            <RefreshCw color="#374151" size={18} />
            <Text style={{ fontWeight: '700', color: '#374151', fontSize: 15 }}>
              Regenerate List
            </Text>
          </TouchableOpacity>
        </ScrollView>
      </View>
    );
  }

  return (
    <KeyboardAvoidingAnimatedView style={{ flex: 1 }}>
      <View style={{ flex: 1, backgroundColor: '#fff', paddingTop: insets.top }}>
        <StatusBar style="dark" />
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ padding: 20, paddingBottom: insets.bottom + 32 }}
        >
          {/* Header */}
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 8 }}>
            <View
              style={{
                width: 44,
                height: 44,
                backgroundColor: '#000',
                borderRadius: 14,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Luggage color="#fff" size={22} />
            </View>
            <View>
              <Text style={{ fontSize: 24, fontWeight: '900', letterSpacing: -0.5 }}>
                Packing List
              </Text>
              <Text style={{ color: '#9CA3AF', fontSize: 13 }}>AI-curated from your wardrobe</Text>
            </View>
          </View>

          <View style={{ gap: 14, marginTop: 20 }}>
            {/* Destination */}
            <View>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 8 }}>
                <MapPin color="#6B7280" size={15} />
                <Text style={{ fontWeight: '700', color: '#374151', fontSize: 13 }}>
                  Destination
                </Text>
              </View>
              <TextInput
                placeholder="e.g. Barcelona, Spain"
                placeholderTextColor="#9CA3AF"
                value={destination}
                onChangeText={setDestination}
                style={{
                  backgroundColor: '#F9FAFB',
                  borderWidth: 1.5,
                  borderColor: '#E5E7EB',
                  borderRadius: 14,
                  padding: 14,
                  fontSize: 15,
                  color: '#111',
                }}
              />
            </View>

            {/* Dates */}
            <View style={{ flexDirection: 'row', gap: 12 }}>
              <View style={{ flex: 1 }}>
                <View
                  style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 8 }}
                >
                  <Calendar color="#6B7280" size={15} />
                  <Text style={{ fontWeight: '700', color: '#374151', fontSize: 13 }}>From</Text>
                </View>
                <TextInput
                  placeholder="YYYY-MM-DD"
                  placeholderTextColor="#9CA3AF"
                  value={startDate}
                  onChangeText={setStartDate}
                  style={{
                    backgroundColor: '#F9FAFB',
                    borderWidth: 1.5,
                    borderColor: '#E5E7EB',
                    borderRadius: 14,
                    padding: 14,
                    fontSize: 14,
                    color: '#111',
                  }}
                />
              </View>
              <View style={{ flex: 1 }}>
                <View
                  style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 8 }}
                >
                  <Calendar color="#6B7280" size={15} />
                  <Text style={{ fontWeight: '700', color: '#374151', fontSize: 13 }}>To</Text>
                </View>
                <TextInput
                  placeholder="YYYY-MM-DD"
                  placeholderTextColor="#9CA3AF"
                  value={endDate}
                  onChangeText={setEndDate}
                  style={{
                    backgroundColor: '#F9FAFB',
                    borderWidth: 1.5,
                    borderColor: '#E5E7EB',
                    borderRadius: 14,
                    padding: 14,
                    fontSize: 14,
                    color: '#111',
                  }}
                />
              </View>
            </View>

            {/* Trip Type */}
            <View>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 8 }}>
                <Tag color="#6B7280" size={15} />
                <Text style={{ fontWeight: '700', color: '#374151', fontSize: 13 }}>Trip Type</Text>
              </View>
              <TouchableOpacity
                onPress={() => setShowTripPicker(true)}
                style={{
                  backgroundColor: '#F9FAFB',
                  borderWidth: 1.5,
                  borderColor: '#E5E7EB',
                  borderRadius: 14,
                  padding: 14,
                  flexDirection: 'row',
                  alignItems: 'center',
                }}
              >
                <Text style={{ flex: 1, fontSize: 15, color: tripType ? '#111' : '#9CA3AF' }}>
                  {tripType || 'Select trip type...'}
                </Text>
                <ChevronDown color="#9CA3AF" size={18} />
              </TouchableOpacity>
            </View>

            {/* Activities */}
            <View>
              <Text style={{ fontWeight: '700', color: '#374151', fontSize: 13, marginBottom: 8 }}>
                Activities <Text style={{ color: '#9CA3AF', fontWeight: '500' }}>(optional)</Text>
              </Text>
              <TextInput
                placeholder="e.g. hiking, fine dining, beach"
                placeholderTextColor="#9CA3AF"
                value={activities}
                onChangeText={setActivities}
                style={{
                  backgroundColor: '#F9FAFB',
                  borderWidth: 1.5,
                  borderColor: '#E5E7EB',
                  borderRadius: 14,
                  padding: 14,
                  fontSize: 15,
                  color: '#111',
                }}
              />
            </View>

            {/* Weather */}
            <View>
              <Text style={{ fontWeight: '700', color: '#374151', fontSize: 13, marginBottom: 8 }}>
                Weather / Notes{' '}
                <Text style={{ color: '#9CA3AF', fontWeight: '500' }}>(optional)</Text>
              </Text>
              <TextInput
                placeholder="e.g. hot & humid, rainy season"
                placeholderTextColor="#9CA3AF"
                value={weatherNote}
                onChangeText={setWeatherNote}
                style={{
                  backgroundColor: '#F9FAFB',
                  borderWidth: 1.5,
                  borderColor: '#E5E7EB',
                  borderRadius: 14,
                  padding: 14,
                  fontSize: 15,
                  color: '#111',
                }}
              />
            </View>

            <TouchableOpacity
              onPress={handleGenerate}
              disabled={generating}
              style={{
                backgroundColor: generating ? '#D1D5DB' : '#000',
                borderRadius: 16,
                height: 56,
                alignItems: 'center',
                justifyContent: 'center',
                flexDirection: 'row',
                gap: 8,
                marginTop: 8,
              }}
            >
              {generating ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Sparkles color="#fff" size={22} />
              )}
              <Text style={{ color: '#fff', fontWeight: '800', fontSize: 17 }}>
                {generating ? 'Building your list...' : 'Generate Packing List'}
              </Text>
            </TouchableOpacity>
          </View>
        </ScrollView>

        {/* Trip Type Picker Modal */}
        <Modal
          visible={showTripPicker}
          animationType="slide"
          presentationStyle="pageSheet"
          transparent
        >
          <View style={{ flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.4)' }}>
            <View
              style={{
                backgroundColor: '#fff',
                borderTopLeftRadius: 24,
                borderTopRightRadius: 24,
                padding: 20,
                paddingBottom: insets.bottom + 20,
              }}
            >
              <Text style={{ fontWeight: '800', fontSize: 18, marginBottom: 16 }}>
                Select Trip Type
              </Text>
              <View style={{ gap: 8 }}>
                {TRIP_TYPES.map((t) => (
                  <TouchableOpacity
                    key={t}
                    onPress={() => {
                      setTripType(t);
                      setShowTripPicker(false);
                    }}
                    style={{
                      paddingVertical: 14,
                      paddingHorizontal: 16,
                      borderRadius: 14,
                      backgroundColor: tripType === t ? '#000' : '#F9FAFB',
                      borderWidth: 1.5,
                      borderColor: tripType === t ? '#000' : '#E5E7EB',
                    }}
                  >
                    <Text
                      style={{
                        fontWeight: '600',
                        fontSize: 15,
                        color: tripType === t ? '#fff' : '#374151',
                      }}
                    >
                      {t}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
              <TouchableOpacity
                onPress={() => setShowTripPicker(false)}
                style={{ marginTop: 16, padding: 14, alignItems: 'center' }}
              >
                <Text style={{ color: '#9CA3AF', fontWeight: '600' }}>Cancel</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>
      </View>
    </KeyboardAvoidingAnimatedView>
  );
}
