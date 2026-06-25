import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { StatusBar } from 'expo-status-bar';
import { Filter, Loader2, Search, Shirt } from 'lucide-react-native';
import {
  ActivityIndicator,
  FlatList,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Image } from 'expo-image';

const CATEGORIES = ['All', 'Top', 'Bottom', 'Shoes', 'Outerwear', 'Accessory'];
const SEASONS = ['All', 'Summer', 'Winter', 'Spring', 'Fall'];

const CATEGORY_COLORS: Record<string, { bg: string; text: string }> = {
  Top: { bg: '#EFF6FF', text: '#2563EB' },
  Bottom: { bg: '#F5F3FF', text: '#7C3AED' },
  Shoes: { bg: '#FFFBEB', text: '#D97706' },
  Outerwear: { bg: '#F0FDF4', text: '#059669' },
  Accessory: { bg: '#FFF1F2', text: '#E11D48' },
};

export default function ClosetScreen() {
  const insets = useSafeAreaInsets();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [season, setSeason] = useState('All');

  const { data: items, isLoading } = useQuery({
    queryKey: ['items', category, season],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (category !== 'All') params.append('category', category);
      if (season !== 'All') params.append('season', season);
      const res = await fetch(`/api/items?${params.toString()}`);
      if (!res.ok) throw new Error('Failed to fetch items');
      return res.json();
    },
  });

  const filtered =
    items?.filter(
      (item: any) =>
        item.sub_category?.toLowerCase().includes(search.toLowerCase()) ||
        item.color?.toLowerCase().includes(search.toLowerCase()) ||
        item.brand?.toLowerCase().includes(search.toLowerCase())
    ) ?? [];

  const numColumns = 2;

  return (
    <View style={{ flex: 1, backgroundColor: '#fff', paddingTop: insets.top }}>
      <StatusBar style="dark" />

      {/* Header */}
      <View style={{ paddingHorizontal: 20, paddingTop: 20, paddingBottom: 12 }}>
        <View
          style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' }}
        >
          <View>
            <Text style={{ fontSize: 30, fontWeight: '900', letterSpacing: -0.5 }}>My Closet</Text>
            <Text style={{ color: '#9CA3AF', marginTop: 2, fontSize: 14 }}>
              {items?.length ?? 0} items total
            </Text>
          </View>
        </View>

        {/* Search Bar */}
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            backgroundColor: '#F3F4F6',
            borderRadius: 14,
            paddingHorizontal: 14,
            marginTop: 14,
            height: 44,
          }}
        >
          <Search color="#9CA3AF" size={18} />
          <TextInput
            placeholder="Search items..."
            placeholderTextColor="#9CA3AF"
            value={search}
            onChangeText={setSearch}
            style={{ flex: 1, marginLeft: 10, fontSize: 15, color: '#111' }}
          />
          {search.length > 0 && (
            <TouchableOpacity onPress={() => setSearch('')}>
              <Text style={{ color: '#9CA3AF', fontSize: 18 }}>✕</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Category Filter */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: 20, gap: 8, paddingBottom: 4 }}
      >
        {CATEGORIES.map((cat) => {
          const isActive = category === cat;
          return (
            <TouchableOpacity
              key={cat}
              onPress={() => setCategory(cat)}
              style={{
                paddingHorizontal: 16,
                paddingVertical: 8,
                borderRadius: 20,
                backgroundColor: isActive ? '#000' : '#F3F4F6',
              }}
            >
              <Text
                style={{ color: isActive ? '#fff' : '#6B7280', fontWeight: '600', fontSize: 13 }}
              >
                {cat}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {/* Season Filter */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: 20, gap: 8, paddingTop: 8, paddingBottom: 12 }}
      >
        {SEASONS.map((s) => {
          const isActive = season === s;
          return (
            <TouchableOpacity
              key={s}
              onPress={() => setSeason(s)}
              style={{
                paddingHorizontal: 14,
                paddingVertical: 6,
                borderRadius: 20,
                backgroundColor: isActive ? '#111' : 'transparent',
                borderWidth: 1,
                borderColor: isActive ? '#000' : '#E5E7EB',
              }}
            >
              <Text
                style={{ color: isActive ? '#fff' : '#6B7280', fontWeight: '600', fontSize: 12 }}
              >
                {s}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {/* Content */}
      {isLoading ? (
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 }}>
          <ActivityIndicator size="large" color="#000" />
          <Text style={{ color: '#9CA3AF', fontSize: 15 }}>Loading your wardrobe...</Text>
        </View>
      ) : filtered.length === 0 ? (
        <View
          style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, padding: 32 }}
        >
          <View
            style={{
              width: 72,
              height: 72,
              backgroundColor: '#F3F4F6',
              borderRadius: 36,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Shirt color="#D1D5DB" size={36} />
          </View>
          <Text style={{ fontSize: 18, fontWeight: '700', color: '#111' }}>No items found</Text>
          <Text style={{ color: '#9CA3AF', textAlign: 'center', fontSize: 14 }}>
            Try adjusting your filters or upload some new clothes.
          </Text>
          <TouchableOpacity
            onPress={() => {
              setSearch('');
              setCategory('All');
              setSeason('All');
            }}
            style={{
              borderWidth: 1,
              borderColor: '#E5E7EB',
              borderRadius: 12,
              paddingHorizontal: 20,
              paddingVertical: 10,
              marginTop: 4,
            }}
          >
            <Text style={{ fontWeight: '600', fontSize: 14 }}>Clear Filters</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={filtered}
          numColumns={numColumns}
          keyExtractor={(item: any) => String(item.id)}
          contentContainerStyle={{ paddingHorizontal: 12, paddingBottom: insets.bottom + 20 }}
          columnWrapperStyle={{ gap: 12 }}
          ItemSeparatorComponent={() => <View style={{ height: 12 }} />}
          renderItem={({ item }: { item: any }) => {
            const catStyle = CATEGORY_COLORS[item.category] ?? { bg: '#F3F4F6', text: '#6B7280' };
            return (
              <View style={{ flex: 1 }}>
                <View
                  style={{
                    borderRadius: 20,
                    overflow: 'hidden',
                    aspectRatio: 3 / 4,
                    backgroundColor: '#F3F4F6',
                  }}
                >
                  <Image
                    source={{ uri: item.image_url }}
                    style={{ width: '100%', height: '100%' }}
                    contentFit="cover"
                  />
                  <View
                    style={{
                      position: 'absolute',
                      top: 10,
                      right: 10,
                      backgroundColor: '#fff',
                      borderRadius: 20,
                      paddingHorizontal: 8,
                      paddingVertical: 3,
                    }}
                  >
                    <Text style={{ fontSize: 10, fontWeight: '700', color: '#374151' }}>
                      {item.season}
                    </Text>
                  </View>
                </View>
                <View style={{ marginTop: 8, paddingHorizontal: 2 }}>
                  <Text
                    style={{ fontWeight: '700', fontSize: 13, color: '#111' }}
                    numberOfLines={1}
                  >
                    {item.sub_category}
                  </Text>
                  <View
                    style={{ flexDirection: 'row', alignItems: 'center', marginTop: 4, gap: 6 }}
                  >
                    <View
                      style={{
                        paddingHorizontal: 7,
                        paddingVertical: 2,
                        borderRadius: 8,
                        backgroundColor: catStyle.bg,
                      }}
                    >
                      <Text style={{ fontSize: 10, fontWeight: '700', color: catStyle.text }}>
                        {item.category}
                      </Text>
                    </View>
                    <Text style={{ fontSize: 11, color: '#9CA3AF' }}>{item.color}</Text>
                  </View>
                </View>
              </View>
            );
          }}
        />
      )}
    </View>
  );
}
