// mobile/app/(tabs)/goals.tsx
import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TextInput,
  TouchableOpacity,
  RefreshControl,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import {
  Search,
  Plus,
  Pin,
  PinOff,
  Trash2,
  Filter,
} from 'lucide-react-native';
import { DESIGN_TOKENS } from '../../src/lib/theme';
import { useGoals } from '../../src/hooks/useGoals';
import { GoalsAggregateStats } from '../../src/components/GoalsAggregateStats';
import { GoalCard } from '../../src/components/GoalCard';
import { supabase } from '../../src/lib/supabase';
import type { Goal } from '../../src/types';

const CATEGORIES = [
  { id: 'all', label: 'All' },
  { id: 'health', label: 'Health' },
  { id: 'career', label: 'Career' },
  { id: 'learning', label: 'Learning' },
  { id: 'finance', label: 'Finance' },
  { id: 'habits', label: 'Habits' },
];

export default function GoalsScreen() {
  const router = useRouter();
  const { goals, loading, refreshGoals, setGoals } = useGoals();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [isRefreshing, setIsRefreshing] = useState(false);

  const onRefresh = async () => {
    setIsRefreshing(true);
    await refreshGoals();
    setIsRefreshing(false);
  };

  const handleTogglePin = async (goal: Goal) => {
    const nextPinState = !goal.is_pinned;
    setGoals((prev) =>
      prev.map((g) => (g.id === goal.id ? { ...g, is_pinned: nextPinState } : g)),
    );

    if (!goal.id.startsWith('sample-')) {
      try {
        await supabase
          .from('goals')
          .update({ is_pinned: nextPinState })
          .eq('id', goal.id);
      } catch (err) {
        console.warn('Failed to update pin in supabase:', err);
      }
    }
  };

  const handleDeleteGoal = (goal: Goal) => {
    Alert.alert(
      'Delete Goal',
      `Are you sure you want to remove "${goal.title}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            setGoals((prev) => prev.filter((g) => g.id !== goal.id));
            if (!goal.id.startsWith('sample-')) {
              try {
                await supabase.from('goals').delete().eq('id', goal.id);
              } catch (err) {
                console.warn('Failed to delete goal in supabase:', err);
              }
            }
          },
        },
      ],
    );
  };

  // Filtered and searched goals list
  const filteredGoals = useMemo(() => {
    return goals.filter((goal) => {
      // Category filter matching
      const matchesCategory =
        selectedCategory === 'all' ||
        (goal.category && goal.category.toLowerCase() === selectedCategory.toLowerCase());

      // Search query matching
      const matchesSearch =
        searchQuery.trim() === '' ||
        goal.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (goal.category && goal.category.toLowerCase().includes(searchQuery.toLowerCase()));

      return matchesCategory && matchesSearch;
    });
  }, [goals, selectedCategory, searchQuery]);

  return (
    <SafeAreaView style={styles.container}>
      {/* Header with Title and Create Action */}
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>Goals</Text>
          <Text style={styles.subtitle}>Track, measure, and accomplish</Text>
        </View>
        <TouchableOpacity
          style={styles.createButton}
          onPress={() => router.push('/create-goal')}
          accessibilityRole="button"
          accessibilityLabel="Create New Goal"
        >
          <Plus size={18} color="#ffffff" />
          <Text style={styles.createButtonText}>New Goal</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.scrollArea}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing || loading}
            onRefresh={onRefresh}
            tintColor={DESIGN_TOKENS.colors.primaryAccent}
          />
        }
      >
        {/* Search Query Input */}
        <View style={styles.searchContainer}>
          <Search size={18} color={DESIGN_TOKENS.colors.mutedText} style={styles.searchIcon} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search goals or categories..."
            placeholderTextColor={DESIGN_TOKENS.colors.mutedText}
            value={searchQuery}
            onChangeText={setSearchQuery}
            autoCorrect={false}
          />
        </View>

        {/* Category Filter Tabs */}
        <View style={styles.categoryFilterRow}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.categoryChips}
          >
            {CATEGORIES.map((cat) => {
              const isSelected = selectedCategory === cat.id;
              return (
                <TouchableOpacity
                  key={cat.id}
                  style={[styles.categoryChip, isSelected && styles.categoryChipActive]}
                  onPress={() => setSelectedCategory(cat.id)}
                  accessibilityRole="button"
                  accessibilityLabel={`Filter by ${cat.label}`}
                >
                  <Text
                    style={[
                      styles.categoryChipText,
                      isSelected && styles.categoryChipTextActive,
                    ]}
                  >
                    {cat.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>

        {/* Goals Aggregate Statistics */}
        <GoalsAggregateStats goals={goals} />

        {/* Goals List Section */}
        <View style={styles.listHeaderRow}>
          <Text style={styles.sectionTitle}>
            {selectedCategory === 'all'
              ? 'All Goals'
              : `${CATEGORIES.find((c) => c.id === selectedCategory)?.label} Goals`}
            {' '}({filteredGoals.length})
          </Text>
        </View>

        {filteredGoals.length === 0 ? (
          <View style={styles.emptyState}>
            <Filter size={36} color={DESIGN_TOKENS.colors.mutedText} />
            <Text style={styles.emptyTitle}>No matching goals</Text>
            <Text style={styles.emptySubtitle}>
              Try adjusting your search query or category filter.
            </Text>
          </View>
        ) : (
          filteredGoals.map((goal) => (
            <View key={goal.id} style={styles.goalCardWrapper}>
              <GoalCard
                goal={goal}
                onPress={() =>
                  router.push({
                    pathname: '/goal/[id]',
                    params: { id: goal.id },
                  })
                }
              />
              {/* Card Action Overlay Buttons */}
              <View style={styles.cardActionsRow}>
                <TouchableOpacity
                  style={styles.actionBtn}
                  onPress={() => handleTogglePin(goal)}
                  accessibilityRole="button"
                  accessibilityLabel={goal.is_pinned ? 'Unpin goal' : 'Pin goal'}
                >
                  {goal.is_pinned ? (
                    <PinOff size={16} color={DESIGN_TOKENS.colors.primaryAccent} />
                  ) : (
                    <Pin size={16} color={DESIGN_TOKENS.colors.mutedText} />
                  )}
                  <Text style={styles.actionBtnText}>
                    {goal.is_pinned ? 'Pinned' : 'Pin'}
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.actionBtn}
                  onPress={() => handleDeleteGoal(goal)}
                  accessibilityRole="button"
                  accessibilityLabel="Delete goal"
                >
                  <Trash2 size={16} color="#ef4444" />
                  <Text style={[styles.actionBtnText, { color: '#ef4444' }]}>
                    Delete
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: DESIGN_TOKENS.colors.darkCanvas,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: DESIGN_TOKENS.colors.borderSubtle,
  },
  title: {
    fontSize: 26,
    fontWeight: '800',
    color: DESIGN_TOKENS.colors.primaryText,
  },
  subtitle: {
    fontSize: 13,
    color: DESIGN_TOKENS.colors.secondaryText,
    marginTop: 2,
  },
  createButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: DESIGN_TOKENS.colors.primaryAccent,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 20,
    gap: 6,
  },
  createButtonText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '700',
  },
  scrollArea: {
    flex: 1,
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 100,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: DESIGN_TOKENS.colors.raisedSurface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: DESIGN_TOKENS.colors.borderSubtle,
    paddingHorizontal: 14,
    marginBottom: 14,
    height: 46,
  },
  searchIcon: {
    marginRight: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    color: DESIGN_TOKENS.colors.primaryText,
  },
  categoryFilterRow: {
    marginBottom: 20,
  },
  categoryChips: {
    flexDirection: 'row',
    gap: 8,
  },
  categoryChip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 18,
    backgroundColor: DESIGN_TOKENS.colors.raisedSurface,
    borderWidth: 1,
    borderColor: DESIGN_TOKENS.colors.borderSubtle,
  },
  categoryChipActive: {
    backgroundColor: 'rgba(0, 151, 178, 0.18)',
    borderColor: DESIGN_TOKENS.colors.primaryAccent,
  },
  categoryChipText: {
    fontSize: 13,
    fontWeight: '600',
    color: DESIGN_TOKENS.colors.secondaryText,
  },
  categoryChipTextActive: {
    color: DESIGN_TOKENS.colors.primaryAccent,
  },
  listHeaderRow: {
    marginBottom: 14,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: DESIGN_TOKENS.colors.primaryText,
  },
  goalCardWrapper: {
    marginBottom: 14,
  },
  cardActionsRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 12,
    marginTop: -8,
    marginBottom: 6,
    paddingRight: 4,
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 4,
    paddingHorizontal: 8,
  },
  actionBtnText: {
    fontSize: 12,
    fontWeight: '500',
    color: DESIGN_TOKENS.colors.secondaryText,
  },
  emptyState: {
    padding: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: DESIGN_TOKENS.colors.primaryText,
    marginTop: 12,
  },
  emptySubtitle: {
    fontSize: 13,
    color: DESIGN_TOKENS.colors.secondaryText,
    textAlign: 'center',
    marginTop: 4,
  },
});
