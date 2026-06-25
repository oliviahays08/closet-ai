import { useState, useRef, useEffect } from 'react';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as ImagePicker from 'expo-image-picker';
import {
  ActivityIndicator,
  Alert,
  Animated,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Image } from 'expo-image';
import useUpload from '@/utils/useUpload';
import {
  Camera,
  Check,
  CheckCircle2,
  Grid3x3,
  Layers,
  Lightbulb,
  Palette,
  Save,
  ScanLine,
  Shirt,
  Sparkles,
  Tag,
} from 'lucide-react-native';

type UploadMode = 'single' | 'closet';

const SCAN_STAGES = [
  { icon: Camera, label: 'Uploading photo to AI...' },
  { icon: ScanLine, label: 'Scanning for items...' },
  { icon: Layers, label: 'Separating pieces...' },
  { icon: Palette, label: 'Analyzing colors & fabrics...' },
  { icon: Tag, label: 'Identifying styles & seasons...' },
  { icon: Save, label: 'Cataloging your wardrobe...' },
];

const CATEGORIES = ['Top', 'Bottom', 'Shoes', 'Outerwear', 'Accessory'];
const SEASONS = ['Summer', 'Winter', 'Spring', 'Fall', 'All-season'];

export default function UploadScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const [upload, { loading: uploading }] = useUpload();
  const [mode, setMode] = useState<UploadMode>('single');
  const [imageAsset, setImageAsset] = useState<ImagePicker.ImagePickerAsset | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [analysis, setAnalysis] = useState<any>(null);

  // Scan progress
  const [stageIndex, setStageIndex] = useState(0);
  const progressAnim = useRef(new Animated.Value(0)).current;
  const [scanComplete, setScanComplete] = useState(false);
  const [detectedCount, setDetectedCount] = useState(0);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  const clearTimers = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  };

  useEffect(() => () => clearTimers(), []);

  const startScanAnimation = () => {
    setStageIndex(0);
    setScanComplete(false);
    progressAnim.setValue(0);
    Animated.timing(progressAnim, { toValue: 92, duration: 10000, useNativeDriver: false }).start();
    const delays = [1200, 3000, 4800, 6400, 7800, 9200];
    delays.forEach((delay, i) => {
      const t = setTimeout(() => setStageIndex(i), delay);
      timers.current.push(t);
    });
  };

  const completeScan = (count: number) => {
    clearTimers();
    Animated.timing(progressAnim, { toValue: 100, duration: 400, useNativeDriver: false }).start();
    setStageIndex(SCAN_STAGES.length - 1);
    setDetectedCount(count);
    setScanComplete(true);
  };

  const pickImage = async (useCamera: boolean) => {
    const result = useCamera
      ? await ImagePicker.launchCameraAsync({ allowsEditing: false, quality: 0.85 })
      : await ImagePicker.launchImageLibraryAsync({
          mediaTypes: ImagePicker.MediaTypeOptions.Images,
          allowsEditing: false,
          quality: 0.85,
        });
    if (!result.canceled && result.assets[0]) {
      setImageAsset(result.assets[0]);
      setAnalysis(null);
      setScanComplete(false);
      progressAnim.setValue(0);
      setStageIndex(0);
    }
  };

  const handleAnalyze = async () => {
    if (!imageAsset) return;
    try {
      setAnalyzing(true);
      if (mode === 'closet') startScanAnimation();

      const uploadResult = await upload({ reactNativeAsset: imageAsset });
      if ('error' in uploadResult) {
        Alert.alert('Upload Failed', uploadResult.error);
        clearTimers();
        return;
      }

      const res = await fetch('/api/items/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageUrl: uploadResult.url, mode }),
      });

      if (!res.ok) throw new Error('Analysis failed');
      const data = await res.json();

      if (mode === 'closet') {
        completeScan(data.count);
        setTimeout(() => router.push('/closet'), 2500);
      } else {
        setAnalysis({ ...data, imageUrl: uploadResult.url });
      }
    } catch (err: any) {
      clearTimers();
      Alert.alert('Error', err.message || 'Could not analyze image. Please try again.');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleSave = async () => {
    if (!analysis) return;
    try {
      setSaving(true);
      const res = await fetch('/api/items', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(analysis),
      });
      if (!res.ok) throw new Error('Save failed');
      Alert.alert('Added!', 'Item saved to your closet.', [
        { text: 'View Closet', onPress: () => router.push('/closet') },
        {
          text: 'Add Another',
          onPress: () => {
            setImageAsset(null);
            setAnalysis(null);
          },
        },
      ]);
    } catch (err) {
      Alert.alert('Error', 'Failed to save item.');
    } finally {
      setSaving(false);
    }
  };

  const progressWidth = progressAnim.interpolate({
    inputRange: [0, 100],
    outputRange: ['0%', '100%'],
  });

  return (
    <View style={{ flex: 1, backgroundColor: '#fff', paddingTop: insets.top }}>
      <StatusBar style="dark" />
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: insets.bottom + 32 }}
      >
        <View style={{ padding: 20 }}>
          <Text style={{ fontSize: 28, fontWeight: '900', letterSpacing: -0.5 }}>
            Add to Closet
          </Text>
          <Text style={{ color: '#9CA3AF', marginTop: 4, fontSize: 14 }}>
            {mode === 'single'
              ? 'AI catalogs your clothing instantly.'
              : 'Scan your whole closet at once.'}
          </Text>
        </View>

        {/* Mode Toggle */}
        <View style={{ flexDirection: 'row', gap: 8, paddingHorizontal: 20, marginBottom: 16 }}>
          {(
            [
              ['single', 'Single Item'],
              ['closet', 'Whole Closet'],
            ] as [UploadMode, string][]
          ).map(([m, label]) => (
            <TouchableOpacity
              key={m}
              onPress={() => {
                setMode(m);
                setAnalysis(null);
                setScanComplete(false);
                progressAnim.setValue(0);
                setStageIndex(0);
              }}
              style={{
                flex: 1,
                paddingVertical: 12,
                borderRadius: 14,
                backgroundColor: mode === m ? '#000' : '#F3F4F6',
                alignItems: 'center',
              }}
            >
              <Text
                style={{ color: mode === m ? '#fff' : '#6B7280', fontWeight: '700', fontSize: 14 }}
              >
                {label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Tip for closet mode */}
        {mode === 'closet' && !analyzing && !scanComplete && (
          <View
            style={{
              marginHorizontal: 20,
              backgroundColor: '#EFF6FF',
              borderRadius: 16,
              padding: 14,
              flexDirection: 'row',
              gap: 10,
              marginBottom: 16,
            }}
          >
            <Lightbulb color="#3B82F6" size={18} style={{ marginTop: 2 }} />
            <View style={{ flex: 1 }}>
              <Text style={{ fontWeight: '700', color: '#1D4ED8', fontSize: 13 }}>Pro Tip</Text>
              <Text style={{ color: '#3B82F6', fontSize: 12, marginTop: 2, lineHeight: 17 }}>
                Well-lit photo with clearly visible, spaced-out items gives the best AI results.
              </Text>
            </View>
          </View>
        )}

        {/* Image Preview & Pick Buttons */}
        <View style={{ marginHorizontal: 20 }}>
          {imageAsset ? (
            <View style={{ borderRadius: 20, overflow: 'hidden', height: 260, marginBottom: 12 }}>
              <Image
                source={{ uri: imageAsset.uri }}
                style={{ width: '100%', height: '100%' }}
                contentFit="cover"
              />
              {analyzing && mode === 'closet' && (
                <View
                  style={{
                    position: 'absolute',
                    inset: 0,
                    backgroundColor: 'rgba(0,0,0,0.5)',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 8,
                  }}
                >
                  <ScanLine color="#fff" size={36} />
                  <Text style={{ color: '#fff', fontWeight: '700', fontSize: 15 }}>
                    Scanning...
                  </Text>
                </View>
              )}
            </View>
          ) : (
            <View
              style={{
                height: 200,
                borderRadius: 20,
                borderWidth: 2,
                borderStyle: 'dashed',
                borderColor: '#E5E7EB',
                backgroundColor: '#F9FAFB',
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: 12,
                gap: 10,
              }}
            >
              <View
                style={{
                  width: 64,
                  height: 64,
                  backgroundColor: '#F3F4F6',
                  borderRadius: 32,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Camera color="#9CA3AF" size={30} />
              </View>
              <Text style={{ color: '#9CA3AF', fontSize: 14, fontWeight: '600' }}>
                No photo selected
              </Text>
            </View>
          )}

          <View style={{ flexDirection: 'row', gap: 10, marginBottom: 16 }}>
            <TouchableOpacity
              onPress={() => pickImage(true)}
              disabled={analyzing}
              style={{
                flex: 1,
                borderWidth: 1.5,
                borderColor: '#E5E7EB',
                borderRadius: 14,
                paddingVertical: 12,
                alignItems: 'center',
                flexDirection: 'row',
                justifyContent: 'center',
                gap: 6,
              }}
            >
              <Camera color="#374151" size={18} />
              <Text style={{ fontWeight: '700', fontSize: 14, color: '#374151' }}>Camera</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => pickImage(false)}
              disabled={analyzing}
              style={{
                flex: 1,
                borderWidth: 1.5,
                borderColor: '#E5E7EB',
                borderRadius: 14,
                paddingVertical: 12,
                alignItems: 'center',
                flexDirection: 'row',
                justifyContent: 'center',
                gap: 6,
              }}
            >
              <Grid3x3 color="#374151" size={18} />
              <Text style={{ fontWeight: '700', fontSize: 14, color: '#374151' }}>Gallery</Text>
            </TouchableOpacity>
          </View>

          {/* Analyze Button */}
          <TouchableOpacity
            onPress={handleAnalyze}
            disabled={!imageAsset || analyzing || scanComplete}
            style={{
              backgroundColor: !imageAsset || analyzing || scanComplete ? '#D1D5DB' : '#000',
              borderRadius: 16,
              height: 54,
              alignItems: 'center',
              justifyContent: 'center',
              flexDirection: 'row',
              gap: 8,
              marginBottom: 20,
            }}
          >
            {analyzing ? <ActivityIndicator color="#fff" /> : <Sparkles color="#fff" size={20} />}
            <Text style={{ color: '#fff', fontWeight: '800', fontSize: 16 }}>
              {analyzing
                ? mode === 'closet'
                  ? 'Scanning Closet...'
                  : 'AI is thinking...'
                : mode === 'closet'
                  ? 'Scan Whole Closet'
                  : 'Analyze with AI'}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Closet Scan Progress */}
        {mode === 'closet' && (analyzing || scanComplete) && (
          <View
            style={{
              marginHorizontal: 20,
              backgroundColor: '#F9FAFB',
              borderRadius: 20,
              borderWidth: 2,
              borderColor: scanComplete ? '#22C55E' : '#000',
              padding: 20,
            }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 4 }}>
              {scanComplete ? (
                <CheckCircle2 color="#22C55E" size={22} />
              ) : (
                <Sparkles color="#000" size={22} />
              )}
              <Text style={{ fontSize: 17, fontWeight: '800' }}>
                {scanComplete ? 'Scan Complete!' : 'Scanning Your Closet...'}
              </Text>
            </View>
            <Text style={{ color: '#9CA3AF', fontSize: 13, marginBottom: 16 }}>
              {scanComplete
                ? 'Redirecting to your wardrobe...'
                : 'This usually takes 10–20 seconds'}
            </Text>

            {/* Progress Bar */}
            <View
              style={{
                height: 10,
                backgroundColor: '#E5E7EB',
                borderRadius: 5,
                marginBottom: 16,
                overflow: 'hidden',
              }}
            >
              <Animated.View
                style={{
                  height: '100%',
                  borderRadius: 5,
                  backgroundColor: scanComplete ? '#22C55E' : '#000',
                  width: progressWidth,
                }}
              />
            </View>

            {/* Stages */}
            <View style={{ gap: 10 }}>
              {SCAN_STAGES.map((stage, i) => {
                const Icon = stage.icon;
                const done = i < stageIndex || scanComplete;
                const active = i === stageIndex && !scanComplete;
                return (
                  <View
                    key={i}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 10,
                      opacity: done || active ? 1 : 0.3,
                    }}
                  >
                    <View
                      style={{
                        width: 28,
                        height: 28,
                        borderRadius: 14,
                        backgroundColor: done ? '#DCFCE7' : active ? '#000' : '#F3F4F6',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      {done ? (
                        <Check color="#22C55E" size={14} />
                      ) : (
                        <Icon color={active ? '#fff' : '#9CA3AF'} size={13} />
                      )}
                    </View>
                    <Text
                      style={{
                        fontSize: 13,
                        fontWeight: active ? '700' : '500',
                        color: done ? '#16A34A' : active ? '#000' : '#9CA3AF',
                        flex: 1,
                      }}
                    >
                      {stage.label}
                    </Text>
                  </View>
                );
              })}
            </View>

            {scanComplete && (
              <View
                style={{
                  backgroundColor: '#DCFCE7',
                  borderRadius: 14,
                  padding: 16,
                  marginTop: 16,
                  alignItems: 'center',
                }}
              >
                <Text style={{ fontSize: 40, fontWeight: '900', color: '#16A34A' }}>
                  {detectedCount}
                </Text>
                <Text style={{ color: '#15803D', fontWeight: '600', fontSize: 14, marginTop: 2 }}>
                  items added to your wardrobe
                </Text>
              </View>
            )}
          </View>
        )}

        {/* Single Item Analysis Result */}
        {mode === 'single' && analysis && (
          <View
            style={{
              marginHorizontal: 20,
              backgroundColor: '#F9FAFB',
              borderRadius: 20,
              borderWidth: 2,
              borderColor: '#000',
              padding: 20,
            }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 4 }}>
              <Check color="#22C55E" size={22} />
              <Text style={{ fontSize: 17, fontWeight: '800' }}>AI Detection Result</Text>
            </View>
            <Text style={{ color: '#9CA3AF', fontSize: 13, marginBottom: 16 }}>
              Review and adjust details below
            </Text>

            <View style={{ gap: 12 }}>
              {/* Category */}
              <View>
                <Text
                  style={{
                    fontSize: 12,
                    fontWeight: '700',
                    color: '#6B7280',
                    marginBottom: 6,
                    textTransform: 'uppercase',
                    letterSpacing: 0.5,
                  }}
                >
                  Category
                </Text>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                  {CATEGORIES.map((cat) => (
                    <TouchableOpacity
                      key={cat}
                      onPress={() => setAnalysis({ ...analysis, category: cat })}
                      style={{
                        paddingHorizontal: 14,
                        paddingVertical: 8,
                        borderRadius: 12,
                        backgroundColor: analysis.category === cat ? '#000' : '#F3F4F6',
                      }}
                    >
                      <Text
                        style={{
                          color: analysis.category === cat ? '#fff' : '#374151',
                          fontWeight: '600',
                          fontSize: 13,
                        }}
                      >
                        {cat}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              {/* Sub-category */}
              <View>
                <Text
                  style={{
                    fontSize: 12,
                    fontWeight: '700',
                    color: '#6B7280',
                    marginBottom: 6,
                    textTransform: 'uppercase',
                    letterSpacing: 0.5,
                  }}
                >
                  Sub-category
                </Text>
                <TextInput
                  value={analysis.subCategory}
                  onChangeText={(t) => setAnalysis({ ...analysis, subCategory: t })}
                  style={{
                    backgroundColor: '#fff',
                    borderWidth: 1.5,
                    borderColor: '#E5E7EB',
                    borderRadius: 12,
                    padding: 12,
                    fontSize: 14,
                    color: '#111',
                  }}
                />
              </View>

              {/* Color */}
              <View>
                <Text
                  style={{
                    fontSize: 12,
                    fontWeight: '700',
                    color: '#6B7280',
                    marginBottom: 6,
                    textTransform: 'uppercase',
                    letterSpacing: 0.5,
                  }}
                >
                  Color
                </Text>
                <TextInput
                  value={analysis.color}
                  onChangeText={(t) => setAnalysis({ ...analysis, color: t })}
                  style={{
                    backgroundColor: '#fff',
                    borderWidth: 1.5,
                    borderColor: '#E5E7EB',
                    borderRadius: 12,
                    padding: 12,
                    fontSize: 14,
                    color: '#111',
                  }}
                />
              </View>

              {/* Style */}
              <View>
                <Text
                  style={{
                    fontSize: 12,
                    fontWeight: '700',
                    color: '#6B7280',
                    marginBottom: 6,
                    textTransform: 'uppercase',
                    letterSpacing: 0.5,
                  }}
                >
                  Style
                </Text>
                <TextInput
                  value={analysis.style}
                  onChangeText={(t) => setAnalysis({ ...analysis, style: t })}
                  style={{
                    backgroundColor: '#fff',
                    borderWidth: 1.5,
                    borderColor: '#E5E7EB',
                    borderRadius: 12,
                    padding: 12,
                    fontSize: 14,
                    color: '#111',
                  }}
                />
              </View>

              {/* Season */}
              <View>
                <Text
                  style={{
                    fontSize: 12,
                    fontWeight: '700',
                    color: '#6B7280',
                    marginBottom: 6,
                    textTransform: 'uppercase',
                    letterSpacing: 0.5,
                  }}
                >
                  Season
                </Text>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                  {SEASONS.map((s) => (
                    <TouchableOpacity
                      key={s}
                      onPress={() => setAnalysis({ ...analysis, season: s })}
                      style={{
                        paddingHorizontal: 14,
                        paddingVertical: 8,
                        borderRadius: 12,
                        backgroundColor: analysis.season === s ? '#000' : '#F3F4F6',
                      }}
                    >
                      <Text
                        style={{
                          color: analysis.season === s ? '#fff' : '#374151',
                          fontWeight: '600',
                          fontSize: 13,
                        }}
                      >
                        {s}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            </View>

            <TouchableOpacity
              onPress={handleSave}
              disabled={saving}
              style={{
                backgroundColor: '#000',
                borderRadius: 16,
                height: 52,
                alignItems: 'center',
                justifyContent: 'center',
                marginTop: 20,
                flexDirection: 'row',
                gap: 8,
              }}
            >
              {saving ? <ActivityIndicator color="#fff" /> : <Shirt color="#fff" size={20} />}
              <Text style={{ color: '#fff', fontWeight: '800', fontSize: 16 }}>
                {saving ? 'Saving...' : 'Add to Closet'}
              </Text>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>
    </View>
  );
}
