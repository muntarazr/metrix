// mobile/src/components/DuelRoom.tsx
import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  ScrollView,
  Share,
} from 'react-native';
import {
  Swords,
  Users,
  Copy,
  Check,
  Share2,
  Trophy,
  Flame,
  ArrowRight,
} from 'lucide-react-native';
import { DESIGN_TOKENS } from '../lib/theme';

export interface DuelRoomProps {
  goalId: string;
  goalTitle?: string;
  creatorPoints?: number;
  opponentPoints?: number;
  inviteCode?: string;
}

export function DuelRoom({
  goalId,
  goalTitle = 'Consistency Showdown',
  creatorPoints = 340,
  opponentPoints = 280,
  inviteCode: initialCode,
}: DuelRoomProps) {
  // 10-character duel invite code (e.g. "MTX-98F2KD")
  const [inviteCode] = useState(
    () => initialCode || `MTX-${Math.random().toString(36).substring(2, 8).toUpperCase()}`,
  );
  const [copied, setCopied] = useState(false);
  const [joinCodeInput, setJoinCodeInput] = useState('');
  const [opponentName, setOpponentName] = useState<string>('Rival Challenger');
  const [isJoined, setIsJoined] = useState(false);

  // Scoreboard calculation
  const totalPoints = Math.max(1, creatorPoints + opponentPoints);
  const creatorRatio = Math.round((creatorPoints / totalPoints) * 100);
  const opponentRatio = 100 - creatorRatio;

  const handleCopyCode = async () => {
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleShareInvite = async () => {
    try {
      await Share.share({
        message: `Join my 1v1 METRIX Goal Duel for "${goalTitle}"! Use invite code: ${inviteCode}`,
      });
    } catch (err) {
      console.warn('Share error:', err);
    }
  };

  const handleJoinWithCode = () => {
    if (!joinCodeInput.trim()) return;
    setIsJoined(true);
    setOpponentName(`Challenger (${joinCodeInput.trim().toUpperCase()})`);
    setJoinCodeInput('');
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.titleRow}>
          <Swords size={20} color={DESIGN_TOKENS.colors.primaryAccent} />
          <Text style={styles.title}>1v1 Challenge Duel Room</Text>
        </View>
        <View style={styles.liveBadge}>
          <View style={styles.liveDot} />
          <Text style={styles.liveText}>LIVE</Text>
        </View>
      </View>

      {/* 10-Character Invite Code Box */}
      <View style={styles.inviteCard}>
        <View style={styles.inviteHeader}>
          <Text style={styles.inviteLabel}>10-Char Challenge Invite Code</Text>
          <Text style={styles.inviteSub}>Share code to duel a rival head-to-head</Text>
        </View>

        <View style={styles.codeRow}>
          <Text style={styles.codeText}>{inviteCode}</Text>
          <TouchableOpacity
            style={styles.copyBtn}
            onPress={handleCopyCode}
            accessibilityRole="button"
            accessibilityLabel="Copy invite code"
          >
            {copied ? (
              <Check size={16} color={DESIGN_TOKENS.colors.success} />
            ) : (
              <Copy size={16} color={DESIGN_TOKENS.colors.primaryText} />
            )}
            <Text style={styles.copyBtnText}>{copied ? 'Copied' : 'Copy'}</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.shareBtn}
            onPress={handleShareInvite}
            accessibilityRole="button"
            accessibilityLabel="Share invite code"
          >
            <Share2 size={16} color="#ffffff" />
          </TouchableOpacity>
        </View>
      </View>

      {/* Live Scoreboard */}
      <View style={styles.scoreboardCard}>
        <View style={styles.scoreboardHeader}>
          <Trophy size={18} color="#eab308" />
          <Text style={styles.scoreboardTitle}>Live Scoreboard</Text>
        </View>

        <View style={styles.competitorsRow}>
          {/* Creator / You */}
          <View style={styles.competitor}>
            <Text style={styles.competitorLabel}>You</Text>
            <Text style={styles.competitorPoints}>{creatorPoints} pts</Text>
            <View style={styles.streakRow}>
              <Flame size={12} color="#f59e0b" />
              <Text style={styles.streakText}>5d streak</Text>
            </View>
          </View>

          <View style={styles.vsBox}>
            <Text style={styles.vsText}>VS</Text>
          </View>

          {/* Opponent */}
          <View style={[styles.competitor, { alignItems: 'flex-end' }]}>
            <Text style={styles.competitorLabel}>{opponentName}</Text>
            <Text style={styles.competitorPoints}>{opponentPoints} pts</Text>
            <View style={styles.streakRow}>
              <Flame size={12} color="#f59e0b" />
              <Text style={styles.streakText}>4d streak</Text>
            </View>
          </View>
        </View>

        {/* Tug-of-war comparison bar */}
        <View style={styles.progressTrack}>
          <View style={[styles.creatorBar, { width: `${creatorRatio}%` }]} />
          <View style={[styles.opponentBar, { width: `${opponentRatio}%` }]} />
        </View>
      </View>

      {/* Activity Feed */}
      <View style={styles.feedCard}>
        <Text style={styles.feedTitle}>Duel Activity Feed</Text>
        <View style={styles.feedItem}>
          <View style={[styles.feedDot, { backgroundColor: DESIGN_TOKENS.colors.primaryAccent }]} />
          <View style={styles.feedInfo}>
            <Text style={styles.feedActor}>You logged Morning Focus</Text>
            <Text style={styles.feedTime}>2 hours ago · +30 pts</Text>
          </View>
        </View>

        <View style={styles.feedItem}>
          <View style={[styles.feedDot, { backgroundColor: '#eab308' }]} />
          <View style={styles.feedInfo}>
            <Text style={styles.feedActor}>{opponentName} completed Conditioning</Text>
            <Text style={styles.feedTime}>5 hours ago · +40 pts</Text>
          </View>
        </View>

        <View style={styles.feedItem}>
          <View style={[styles.feedDot, { backgroundColor: DESIGN_TOKENS.colors.primaryAccent }]} />
          <View style={styles.feedInfo}>
            <Text style={styles.feedActor}>You completed 2-min Reflection</Text>
            <Text style={styles.feedTime}>Yesterday · +10 pts</Text>
          </View>
        </View>
      </View>

      {/* Join Another Duel by Code */}
      <View style={styles.joinCard}>
        <Text style={styles.joinTitle}>Join a Rival&apos;s Duel</Text>
        <View style={styles.joinInputRow}>
          <TextInput
            style={styles.joinInput}
            placeholder="Enter 10-char duel code..."
            placeholderTextColor={DESIGN_TOKENS.colors.mutedText}
            value={joinCodeInput}
            onChangeText={setJoinCodeInput}
            autoCapitalize="characters"
          />
          <TouchableOpacity
            style={styles.joinBtn}
            onPress={handleJoinWithCode}
          >
            <Text style={styles.joinBtnText}>Join</Text>
            <ArrowRight size={14} color="#ffffff" />
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: DESIGN_TOKENS.colors.raisedSurface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: DESIGN_TOKENS.colors.borderSubtle,
    padding: 16,
    marginVertical: 10,
    gap: 14,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
    color: DESIGN_TOKENS.colors.primaryText,
  },
  liveBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(239, 68, 68, 0.15)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#ef4444',
  },
  liveText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#ef4444',
  },
  inviteCard: {
    backgroundColor: DESIGN_TOKENS.colors.darkCanvas,
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: DESIGN_TOKENS.colors.borderSubtle,
  },
  inviteHeader: {
    marginBottom: 8,
  },
  inviteLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: DESIGN_TOKENS.colors.primaryText,
  },
  inviteSub: {
    fontSize: 11,
    color: DESIGN_TOKENS.colors.secondaryText,
    marginTop: 2,
  },
  codeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  codeText: {
    flex: 1,
    fontSize: 16,
    fontWeight: '800',
    color: DESIGN_TOKENS.colors.primaryAccent,
    letterSpacing: 1.5,
  },
  copyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: DESIGN_TOKENS.colors.raisedSurface,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: DESIGN_TOKENS.colors.borderSubtle,
  },
  copyBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: DESIGN_TOKENS.colors.primaryText,
  },
  shareBtn: {
    backgroundColor: DESIGN_TOKENS.colors.primaryAccent,
    padding: 8,
    borderRadius: 8,
  },
  scoreboardCard: {
    backgroundColor: DESIGN_TOKENS.colors.darkCanvas,
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: DESIGN_TOKENS.colors.borderSubtle,
  },
  scoreboardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 10,
  },
  scoreboardTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: DESIGN_TOKENS.colors.primaryText,
  },
  competitorsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  competitor: {
    flex: 1,
  },
  competitorLabel: {
    fontSize: 12,
    color: DESIGN_TOKENS.colors.secondaryText,
    marginBottom: 2,
  },
  competitorPoints: {
    fontSize: 20,
    fontWeight: '800',
    color: DESIGN_TOKENS.colors.primaryText,
  },
  streakRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 2,
  },
  streakText: {
    fontSize: 11,
    color: '#f59e0b',
  },
  vsBox: {
    paddingHorizontal: 10,
  },
  vsText: {
    fontSize: 14,
    fontWeight: '900',
    color: DESIGN_TOKENS.colors.mutedText,
  },
  progressTrack: {
    height: 8,
    borderRadius: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    flexDirection: 'row',
    overflow: 'hidden',
  },
  creatorBar: {
    backgroundColor: DESIGN_TOKENS.colors.primaryAccent,
    height: '100%',
  },
  opponentBar: {
    backgroundColor: '#eab308',
    height: '100%',
  },
  feedCard: {
    gap: 8,
  },
  feedTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: DESIGN_TOKENS.colors.secondaryText,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  feedItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 4,
  },
  feedDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  feedInfo: {
    flex: 1,
  },
  feedActor: {
    fontSize: 13,
    color: DESIGN_TOKENS.colors.primaryText,
    fontWeight: '500',
  },
  feedTime: {
    fontSize: 11,
    color: DESIGN_TOKENS.colors.mutedText,
  },
  joinCard: {
    backgroundColor: DESIGN_TOKENS.colors.darkCanvas,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: DESIGN_TOKENS.colors.borderSubtle,
    gap: 8,
  },
  joinTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: DESIGN_TOKENS.colors.primaryText,
  },
  joinInputRow: {
    flexDirection: 'row',
    gap: 8,
  },
  joinInput: {
    flex: 1,
    backgroundColor: DESIGN_TOKENS.colors.raisedSurface,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: DESIGN_TOKENS.colors.borderSubtle,
    paddingHorizontal: 12,
    paddingVertical: 6,
    color: DESIGN_TOKENS.colors.primaryText,
    fontSize: 13,
  },
  joinBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: DESIGN_TOKENS.colors.primaryAccent,
    paddingHorizontal: 14,
    borderRadius: 8,
    gap: 4,
  },
  joinBtnText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '700',
  },
});

export default DuelRoom;
