import { useEffect, useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import { Text } from './Text';
import { wordFor } from '../lib/sentences';
import { F, makeStyles, useTheme } from '../lib/theme';

interface Part {
  text: string; // token with trailing punctuation/space, as written
  word: string | null; // the clickable token, null for spaces/punctuation only
}

/** Split a sentence into words keeping their punctuation, so the row reads exactly like the original. */
const split = (s: string): Part[] =>
  s.split(/(\s+)/).filter(Boolean).map((chunk) => ({ text: chunk, word: /\S/.test(chunk) ? chunk : null }));

/** Italian sentence where every word can be tapped to show its English translation above it. */
export function TappableSentence({ text }: { text: string }) {
  const s = useStyles();
  const { c } = useTheme();
  const [open, setOpen] = useState<number | null>(null);
  const parts = useMemo(() => split(text), [text]);
  useEffect(() => setOpen(null), [text]);

  return (
    <View style={s.row}>
      {parts.map((p, i) => {
        if (!p.word) return null;
        // A chunk like "c'è" holds two tokens; show both translations.
        const words = wordFor(p.word);
        const active = open === i;
        return (
          <View key={i} style={[s.cell, active && s.cellActive]}>
            {active && (
              <View pointerEvents="none" style={s.popWrap}>
                <View style={s.pop}>
                  {words.length ? (
                    words.map((w, j) => (
                      <Text key={j} style={s.popText} numberOfLines={2}>
                        {w.lemma && <Text style={s.popLemma}>{w.lemma} · </Text>}
                        {w.en}
                      </Text>
                    ))
                  ) : (
                    <Text style={s.popText}>Name</Text>
                  )}
                </View>
                <View style={s.arrow} />
              </View>
            )}
            <Pressable
              onPress={() => setOpen(active ? null : i)}
              hitSlop={{ top: 6, bottom: 6, left: 2, right: 2 }}
              style={[s.word, { borderColor: active ? c.primary : c.border, backgroundColor: active ? c.accent.purple.soft : 'transparent' }]}
            >
              <Text style={s.it}>{p.word}</Text>
            </Pressable>
          </View>
        );
      })}
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 6, rowGap: 6, flexShrink: 1 },
  cell: { alignItems: 'center' },
  cellActive: { zIndex: 10, elevation: 10 },
  word: { borderBottomWidth: 2, borderRadius: 6, paddingHorizontal: 2 },
  it: { ...F.semibold, fontSize: 22, lineHeight: 30, color: c.text },
  popWrap: { position: 'absolute', bottom: '100%', left: -120, right: -120, alignItems: 'center', marginBottom: 4 },
  pop: { backgroundColor: c.primary, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 7, maxWidth: 220, gap: 2 },
  popText: { ...F.semibold, fontSize: 15, color: '#fff', textAlign: 'center' },
  popLemma: { ...F.regular, color: 'rgba(255,255,255,0.75)' },
  arrow: {
    width: 0,
    height: 0,
    borderLeftWidth: 6,
    borderRightWidth: 6,
    borderTopWidth: 6,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    borderTopColor: c.primary,
  },
}));
