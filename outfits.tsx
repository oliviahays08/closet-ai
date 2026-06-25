import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { StatusBar } from 'expo-status-bar';
import { Heart, Loader2, MapPin, Shirt, Sparkles, Thermometer, Wind } from 'lucide-react-native';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Modal,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Image } from 'expo-image';

const OCCASIONS = ['Casual', 'Work', 'Date Night', 'Travel', 'Gym', 'Formal'];

export default function OutfitsScreen() {
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();
  const [occasion, setOccasion] = useState('Casual');
  const [generating, setGenerating] = useState(false);
  const [suggestedOutfit, setSuggestedOutfit] = useState<any>(null);
  const [showModal, setShowModal] = useState(false);

  const { data: savedOutfits, isLoading: loadingOutfits } = useQuery({
    queryKey: ['outfits'],
    queryFn: async () => {
      const res = await fetch('/api/outfits');
      if (!res.ok) return [];
      return res.json();
    },
  });

  const { data: weather } = useQuery({
    queryKey: ['weather'],
    queryFn: async () => {
      const res = await fetch('/api/weather');
      if (!res.ok) return null;
      return res.json();
    },
  });

  const handleGenerate = async () => {
    try {
      setGenerating(true);
      const weatherStr = weather
        ? `${weather.current?.condition?.text}, ${weather.current?.temp_c}°C`
        : null;

      const res = await fetch('/api/outfits/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ occasion, weather: weatherStr }),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || 'Failed to generate outfit');
      }

      const outfit = await res.json();
      const itemsRes = await fetch('/api/items');
      const allItems = await itemsRes.json();
      const outfitItems = outfit.items
        .map((id: number) => allItems.find((i: any) => i.id === id))
        .filter(Boolean);

      setSuggestedOutfit({ ...outfit, fullItems: outfitItems });
      setShowModal(true);
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to generate outfit');
    } finally {
      setGenerating(false);
    }
  };

  const saveMutation = useMutation({
    mutationFn: async (outfit: any) => {
      const res = await fetch('/api/outfits', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: outfit.name,
          occasion,
          items: outfit.items,
          isFavorite: true,
        }),
      });
      if (!res.ok) throw new Error('Failed to save outfit');
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['outfits'] });
      setShowModal(false);
      setSuggestedOutfit(null);
      Alert.alert('Saved!', 'Outfit added to your favorites.');
    },
  });

  return (
    <View style={{ flex: 1, backgroundColor: '#fff', paddingTop: insets.top }}>
      <StatusBar style="light" />
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}
      >
        {/* Hero Header */}
        <View style={{ backgroundColor: '#000', padding: 24, paddingTop: 28, paddingBottom: 28 }}>
          <View
            style={{
              backgroundColor: 'rgba(255,255,255,0.15)',
              paddingHorizontal: 10,
              paddingVertical: 4,
              borderRadius: 20,
              alignSelf: 'flex-start',
              marginBottom: 12,
            }}
          >
            <Text style={{ color: '#fff', fontSize: 11, fontWeight: '700' }}>AI STYLIST</Text>
          </View>
          <Text style={{ color: '#fff', fontSize: 28, fontWeight: '900', lineHeight: 34 }}>
            Generate Your{'\n'}Perfect Look
          </Text>
          <Text
            style={{ color: 'rgba(255,255,255,0.6)', marginTop: 8, fontSize: 14, lineHeight: 20 }}
          >
            AI picks outfits from your closet based on occasion and weather.
          </Text>

          {/* Weather Info */}
          {weather && (
            <View
              style={{
                backgroundColor: 'rgba(255,255,255,0.1)',
                borderRadius: 16,
                padding: 14,
                marginTop: 16,
                flexDirection: 'row',
                alignItems: 'center',
                gap: 12,
              }}
            >
              <Image
                source={{ uri: `https:${weather.current?.condition?.icon}` }}
                style={{ width: 40, height: 40 }}
                contentFit="contain"
              />
              <View style={{ flex: 1 }}>
                <Text style={{ color: '#fff', fontWeight: '700', fontSize: 16 }}>
                  {weather.current?.temp_c}° · {weather.current?.condition?.text}
                </Text>
                <Text style={{ color: 'rgba(255,255,255,0.6)', fontSize: 12, marginTop: 2 }}>
                  {weather.location?.name} · Feels {weather.current?.feelslike_c}°
                </Text>
              </View>
            </View>
          )}

          {/* Occasion Selector */}
          <Text
            style={{
              color: 'rgba(255,255,255,0.7)',
              fontSize: 12,
              fontWeight: '700',
              textTransform: 'uppercase',
              letterSpacing: 1,
              marginTop: 20,
              marginBottom: 10,
            }}
          >
            Select Occasion
          </Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={{ marginHorizontal: -4 }}
          >
            <View style={{ flexDirection: 'row', gap: 8, paddingHorizontal: 4 }}>
              {OCCASIONS.map((occ) => {
                const isActive = occasion === occ;
                return (
                  <TouchableOpacity
                    key={occ}
                    onPress={() => setOccasion(occ)}
                    style={{
                      paddingHorizontal: 16,
                      paddingVertical: 8,
                      borderRadius: 20,
                      backgroundColor: isActive ? '#fff' : 'rgba(255,255,255,0.15)',
                    }}
                  >
                    <Text
                      style={{ color: isActive ? '#000' : '#fff', fontWeight: '700', fontSize: 13 }}
                    >
                      {occ}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </ScrollView>

          {/* Generate Button */}
          <TouchableOpacity
            onPress={handleGenerate}
            disabled={generating}
            style={{
              backgroundColor: '#fff',
              borderRadius: 16,
              height: 52,
              alignItems: 'center',
              justifyContent: 'center',
              marginTop: 16,
              flexDirection: 'row',
              gap: 8,
              opacity: generating ? 0.7 : 1,
            }}
          >
            {generating ? <ActivityIndicator color="#000" /> : <Sparkles color="#000" size={20} />}
            <Text style={{ color: '#000', fontWeight: '800', fontSize: 16 }}>
              {generating ? 'Generating...' : 'Generate Outfit'}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Saved Outfits */}
        <View style={{ padding: 20 }}>
          <Text style={{ fontSize: 22, fontWeight: '800', marginBottom: 16 }}>Saved Outfits</Text>
          {loadingOutfits ? (
            <View style={{ alignItems: 'center', paddingVertical: 32 }}>
              <ActivityIndicator color="#000" />
            </View>
          ) : savedOutfits?.length === 0 ? (
            <View
              style={{
                borderWidth: 2,
                borderStyle: 'dashed',
                borderColor: '#E5E7EB',
                borderRadius: 20,
                padding: 40,
                alignItems: 'center',
                gap: 8,
              }}
            >
              <Shirt color="#D1D5DB" size={40} />
              <Text style={{ color: '#9CA3AF', textAlign: 'center', fontSize: 14 }}>
                No saved outfits yet.{'\n'}Generate your first look above!
              </Text>
            </View>
          ) : (
            <View style={{ gap: 14 }}>
              {savedOutfits?.map((outfit: any) => (
                <View
                  key={outfit.id}
                  style={{
                    backgroundColor: '#F9FAFB',
                    borderRadius: 20,
                    padding: 16,
                    shadowColor: '#000',
                    shadowOpacity: 0.04,
                    shadowRadius: 8,
                    shadowOffset: { width: 0, height: 2 },
                    elevation: 1,
                  }}
                >
                  <View
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      marginBottom: 12,
                    }}
                  >
                    <Text style={{ fontWeight: '800', fontSize: 16, flex: 1 }} numberOfLines={1}>
                      {outfit.name}
                    </Text>
                    <Heart color="#EF4444" fill="#EF4444" size={18} />
                  </View>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                    <View style={{ flexDirection: 'row', gap: 8 }}>
                      {outfit.items?.slice(0, 5).map((item: any, i: number) => (
                        <View
                          key={i}
                          style={{
                            width: 70,
                            height: 90,
                            borderRadius: 14,
                            overflow: 'hidden',
                            backgroundColor: '#E5E7EB',
                          }}
                        >
                          <Image
                            source={{ uri: item.image_url }}
                            style={{ width: '100%', height: '100%' }}
                            contentFit="cover"
                          />
                        </View>
                      ))}
                    </View>
                  </ScrollView>
                  <View
                    style={{
                      marginTop: 10,
                      backgroundColor: '#E5E7EB',
                      paddingHorizontal: 10,
                      paddingVertical: 4,
                      borderRadius: 20,
                      alignSelf: 'flex-start',
                    }}
                  >
                    <Text style={{ fontSize: 11, fontWeight: '700', color: '#374151' }}>
                      {outfit.occasion}
                    </Text>
                  </View>
                </View>
              ))}
            </View>
          )}
        </View>
      </ScrollView>

      {/* Outfit Suggestion Modal */}
      <Modal visible={showModal} animationType="slide" presentationStyle="pageSheet">
        <View style={{ flex: 1, backgroundColor: '#fff' }}>
          <View style={{ padding: 20, borderBottomWidth: 1, borderBottomColor: '#F3F4F6' }}>
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <View>
                <View
                  style={{
                    backgroundColor: '#FEF9C3',
                    paddingHorizontal: 10,
                    paddingVertical: 4,
                    borderRadius: 20,
                    alignSelf: 'flex-start',
                    marginBottom: 8,
                  }}
                >
                  <Text style={{ fontSize: 11, fontWeight: '700', color: '#854D0E' }}>
                    AI SUGGESTION
                  </Text>
                </View>
                <Text style={{ fontSize: 22, fontWeight: '900' }} numberOfLines={1}>
                  {suggestedOutfit?.name}
                </Text>
              </View>
              <TouchableOpacity
                onPress={() => setShowModal(false)}
                style={{
                  backgroundColor: '#F3F4F6',
                  borderRadius: 20,
                  width: 36,
                  height: 36,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Text style={{ fontSize: 18, color: '#6B7280' }}>✕</Text>
              </TouchableOpacity>
            </View>
          </View>

          <ScrollView contentContainerStyle={{ padding: 20, gap: 16 }}>
            {suggestedOutfit?.description && (
              <Text style={{ color: '#6B7280', fontSize: 14, lineHeight: 20 }}>
                {suggestedOutfit.description}
              </Text>
            )}
            <View style={{ gap: 12 }}>
              {suggestedOutfit?.fullItems?.map((item: any) => (
                <View
                  key={item.id}
                  style={{
                    flexDirection: 'row',
                    gap: 14,
                    backgroundColor: '#F9FAFB',
                    borderRadius: 16,
                    padding: 12,
                    alignItems: 'center',
                  }}
                >
                  <View
                    style={{
                      width: 72,
                      height: 90,
                      borderRadius: 12,
                      overflow: 'hidden',
                      backgroundColor: '#E5E7EB',
                    }}
                  >
                    <Image
                      source={{ uri: item.image_url }}
                      style={{ width: '100%', height: '100%' }}
                      contentFit="cover"
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontWeight: '700', fontSize: 15 }}>{item.sub_category}</Text>
                    <Text style={{ color: '#9CA3AF', fontSize: 13, marginTop: 2 }}>
                      {item.color}
                    </Text>
                    {item.brand && (
                      <Text style={{ color: '#6B7280', fontSize: 12, marginTop: 2 }}>
                        {item.brand}
                      </Text>
                    )}
                    <View
                      style={{
                        backgroundColor: '#E5E7EB',
                        paddingHorizontal: 8,
                        paddingVertical: 3,
                        borderRadius: 8,
                        alignSelf: 'flex-start',
                        marginTop: 6,
                      }}
                    >
                      <Text style={{ fontSize: 11, fontWeight: '700', color: '#374151' }}>
                        {item.category}
                      </Text>
                    </View>
                  </View>
                </View>
              ))}
            </View>
          </ScrollView>

          <View
            style={{
              padding: 20,
              paddingBottom: insets.bottom + 16,
              flexDirection: 'row',
              gap: 10,
            }}
          >
            <TouchableOpacity
              onPress={() => setShowModal(false)}
              style={{
                flex: 1,
                borderWidth: 1.5,
                borderColor: '#E5E7EB',
                borderRadius: 16,
                height: 52,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Text style={{ fontWeight: '700', fontSize: 15 }}>Dismiss</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => saveMutation.mutate(suggestedOutfit)}
              disabled={saveMutation.isPending}
              style={{
                flex: 2,
                backgroundColor: '#000',
                borderRadius: 16,
                height: 52,
                alignItems: 'center',
                justifyContent: 'center',
                flexDirection: 'row',
                gap: 8,
              }}
            >
              <Heart color="#fff" fill="#fff" size={18} />
              <Text style={{ color: '#fff', fontWeight: '800', fontSize: 15 }}>
                Save to Favorites
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}
