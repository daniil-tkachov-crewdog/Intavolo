import { useCallback, useRef, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Text } from '../components/Text';
import { useFocusEffect } from 'expo-router';
import { useStore } from '../lib/store';
import { useActivity } from '../lib/activity';
import { WORD_BY_ID } from '../lib/vocab';
import { dueAt, isDue, GOALS, STATUSES, STATUS_LABEL, type Outcome, type Status } from '../lib/engine';
import { Exercise } from '../components/Exercise';
import { Button } from '../components/Button';
import { BelowHeader, KeyboardAvoid } from '../components/BelowHeader';
import { StatusPill } from '../components/StatusPill';
import { F, glow, makeStyles, useTheme } from '../lib/theme';

const shuffle = <T,>(a: T[]) => [...a].sort(() => Math.random() - 0.5);

export default function VocabTest() {
  // null = picker screen; otherwise the levels being tested.
  const [levels, setLevels] = useState<Status[] | null>(null);
  return <BelowHeader>{levels ? <Session levels={levels} /> : <Picker onStart={setLevels} />}</BelowHeader>;
}

function Picker({ onStart }: { onStart: (levels: Status[]) => void }) {
  const s = useStyles();
  const { c } = useTheme();
  const [picked, setPicked] = useState<Set<Status>>(new Set());
  const toggle = (st: Status) =>
    setPicked((prev) => {
      const next = new Set(prev);
      next.has(st) ? next.delete(st) : next.add(st);
      return next;
    });

  return (
    <View style={s.picker}>
      <Pressable
        onPress={() => onStart(STATUSES)}
        accessibilityRole="button"
        style={({ pressed }) => [s.random, { backgroundColor: c.primary }, glow, pressed && { opacity: 0.7 }]}
      >
        <Ionicons name="shuffle" size={44} color="#FFFFFF" />
        <Text style={s.randomLabel}>Random</Text>
      </Pressable>

      <View style={s.list}>
        {STATUSES.map((st) => {
          const on = picked.has(st);
          const tone = c.status[st];
          return (
            <Pressable
              key={st}
              onPress={() => toggle(st)}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: on }}
              style={({ pressed }) => [s.row, { borderColor: on ? tone.fg : c.border }, pressed && { opacity: 0.7 }]}
            >
              <View style={[s.dot, { backgroundColor: tone.fg }]} />
              <Text style={s.rowLabel}>{STATUS_LABEL[st]}</Text>
              <Ionicons name={on ? 'checkmark-circle' : 'ellipse-outline'} size={26} color={on ? tone.fg : c.muted} />
            </Pressable>
          );
        })}
      </View>

      <View style={{ flexDirection: 'row' }}>
        <Button label="Start" disabled={!picked.size} onPress={() => onStart(STATUSES.filter((st) => picked.has(st)))} />
      </View>
    </View>
  );
}

function Session({ levels }: { levels: Status[] }) {
  const s = useStyles();
  const { progress, answer } = useStore();
  const { record } = useActivity();
  const [queue, setQueue] = useState<number[]>([]);
  const [i, setI] = useState(0);
  const latest = useRef(progress);
  latest.current = progress;
  const inLevels = useCallback((st: Status) => levels.includes(st), [levels]);

  // Rebuild the queue when the tab gains focus (or on Refresh), not after every answer.
  const build = useCallback(() => {
    const now = Date.now();
    setQueue(shuffle([...latest.current.values()].filter((p) => inLevels(p.status) && isDue(p, now) && WORD_BY_ID.has(p.wordId)).map((p) => p.wordId)));
    setI(0);
  }, [inLevels]);
  useFocusEffect(build);

  const wordId = queue[i];
  const p = wordId !== undefined ? progress.get(wordId) : undefined;
  const word = wordId !== undefined ? WORD_BY_ID.get(wordId) : undefined;

  if (!progress.size) {
    return <Empty title="No words yet" text="Tap Learn or Already Know in Explore to add words." />;
  }

  // Queue was built from the chosen levels; a word may level up mid-session, so check status only when building.
  const pool = [...progress.values()].filter((x) => inLevels(x.status));
  if (!p || !word) {
    if (!pool.length) {
      return <Empty title="No words here yet" text="None of your words are at the chosen levels." />;
    }
    const nextAt = Math.min(...pool.map(dueAt));
    const mins = Math.max(1, Math.ceil((nextAt - Date.now()) / 60000));
    return (
      <Empty
        title="All done for now ✅"
        text={`Next word is ready in ${mins >= 60 * 24 ? Math.round(mins / 1440) + ' d' : mins >= 60 ? Math.round(mins / 60) + ' h' : mins + ' min'}.`}
      >
        <View style={{ flexDirection: 'row', marginTop: 20, width: 180 }}>
          <Button label="Refresh" variant="secondary" onPress={build} />
        </View>
      </Empty>
    );
  }

  const onAnswered = (o: Outcome) => {
    answer(word.id, o);
    record();
    setI((n) => n + 1);
  };

  const goal = p.status === 'mastered' ? null : GOALS[p.status];
  const top = (
    <View style={s.top}>
      <StatusPill status={p.status} label={`${STATUS_LABEL[p.status]}${goal ? `  ${p.count}/${goal}` : '  review'}`} />
      <Text style={s.counter}>
        {i + 1} / {queue.length}
      </Text>
    </View>
  );

  return (
    <KeyboardAvoid>
      <ScrollView contentContainerStyle={s.wrap} keyboardShouldPersistTaps="handled">
        <Exercise key={`${word.id}-${i}`} word={word} status={p.status} top={top} onAnswered={onAnswered} />
      </ScrollView>
    </KeyboardAvoid>
  );
}

function Empty({ title, text, children }: { title: string; text: string; children?: React.ReactNode }) {
  const s = useStyles();
  return (
    <View style={s.empty}>
      <Text style={s.emptyTitle}>{title}</Text>
      <Text style={s.emptyText}>{text}</Text>
      {children}
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  wrap: { flexGrow: 1, paddingHorizontal: 16, paddingTop: 4, paddingBottom: 30 },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  counter: { ...F.regular, fontSize: 14, color: c.muted },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  emptyTitle: { ...F.bold, fontSize: 22, color: c.text },
  picker: { flex: 1, paddingHorizontal: 16, paddingTop: 8, paddingBottom: 20, gap: 14 },
  random: { flex: 1, maxHeight: 240, minHeight: 120, borderRadius: 28, alignItems: 'center', justifyContent: 'center', gap: 6 },
  randomLabel: { ...F.bold, fontSize: 26, color: '#FFFFFF' },
  list: { gap: 8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 54, paddingHorizontal: 16, borderRadius: 18, borderWidth: 1.5, backgroundColor: c.card },
  dot: { width: 10, height: 10, borderRadius: 5 },
  rowLabel: { ...F.semibold, fontSize: 17, color: c.text, flex: 1 },
  emptyText: { ...F.regular, fontSize: 16, color: c.muted, marginTop: 8, textAlign: 'center' },
}));
