import { useState } from 'react';
import { LayoutAnimation, Pressable, View } from 'react-native';
import { SCALE, Text } from './Text';
import { Ionicons } from '@expo/vector-icons';
import type { Word } from '../lib/vocab';
import { useStore } from '../lib/store';
import { F, glow, makeStyles, useTheme } from '../lib/theme';

/**
 * plain: bare icon · soft: round tinted button · solid: round purple button.
 */
export function SpeakButton({ text, size = 22, look = 'plain' }: { text: string; size?: number; look?: 'plain' | 'soft' | 'solid' }) {
  const { speak } = useStore();
  const { c } = useTheme();
  const round = look !== 'plain';
  const box = round ? Math.round(size * (look === 'solid' ? 2.15 : 2)) : undefined;
  return (
    <Pressable
      onPress={() => speak(text)}
      hitSlop={10}
      accessibilityRole="button"
      accessibilityLabel="Play pronunciation"
      style={({ pressed }) => [
        round
          ? { width: box, height: box, borderRadius: box! / 2, alignItems: 'center', justifyContent: 'center', backgroundColor: look === 'solid' ? c.primary : c.accent.purple.soft }
          : { padding: 6 },
        look === 'solid' && glow,
        pressed && { opacity: 0.5 },
      ]}
    >
      <Ionicons name={look === 'plain' ? 'volume-medium-outline' : 'volume-high'} size={size} color={look === 'solid' ? '#FFFFFF' : c.primary} />
    </Pressable>
  );
}

/** Splits a sentence and marks words that look like forms of `word`. */
function highlight(sentence: string, word: string) {
  const w = word.toLowerCase();
  const stem = w.length > 5 ? w.slice(0, w.length - 3) : w;
  return sentence.split(/(\p{L}+)/u).map((part) => {
    const p = part.toLowerCase();
    return { part, hit: p === w || (stem.length >= 3 && stem !== w && p.startsWith(stem)) };
  });
}

const GENDER = { m: 'masculine', f: 'feminine', 'm/f': 'masc./fem.' } as const;

/** Labelled grammatical forms (noun sg/pl, verb tenses, adjective endings), if the word has any. */
function formsOf(word: Word): { label: string; value: string }[] {
  if (word.verb)
    return [
      { label: 'present', value: word.verb.present },
      { label: 'past', value: word.verb.past },
      { label: 'future', value: word.verb.future },
    ];
  if (word.forms)
    return [
      { label: 'masc. sing.', value: word.forms.m_sg },
      { label: 'fem. sing.', value: word.forms.f_sg },
      { label: 'masc. plural', value: word.forms.m_pl },
      { label: 'fem. plural', value: word.forms.f_pl },
    ];
  return [
    ...(word.article ? [{ label: 'singular', value: word.article }] : []),
    ...(word.plural ? [{ label: 'plural', value: word.plural }] : []),
  ];
}

function Forms({ word, compact }: { word: Word; compact?: boolean }) {
  const s = useStyles();
  const forms = formsOf(word).filter((f) => !!f.value);
  if (forms.length === 0) return null;
  const width = forms.length === 3 ? '31.5%' : '48.5%';
  return (
    <View style={[s.forms, compact && { marginTop: 10, rowGap: 6 }]}>
      {forms.map((f) => (
        <View key={f.label} style={[s.form, { width }, compact && { paddingVertical: 6 }]}>
          <Text style={s.formLabel}>{f.label}</Text>
          <Text style={s.formValue}>{f.value}</Text>
        </View>
      ))}
    </View>
  );
}

/**
 * Full word data below the headword: alternatives, forms and examples.
 * `head` also shows the English meaning plus pronunciation and part of speech.
 */
export function WordDetails({ word, head, compact }: { word: Word; head?: boolean; compact?: boolean }) {
  const s = useStyles();
  const { c } = useTheme();
  const [showEx, setShowEx] = useState(false);
  const pos = [word.pos, word.pos === 'noun' && word.gender ? GENDER[word.gender] : null].filter(Boolean).join(' · ');
  const meta = [word.ipa, pos].filter(Boolean).join('  ·  ');
  return (
    <View>
      {head && (
        <>
          <Text style={s.enSmall}>{word.en}</Text>
          {!!meta && <Text style={s.meta}>{meta}</Text>}
        </>
      )}
      {word.alt.length > 0 && <Text style={s.alt}>also: {word.alt.join(', ')}</Text>}
      <Forms word={word} compact={compact} />

      {word.examples.length > 0 && (
        <View style={[s.examples, compact && { marginTop: 10 }]}>
          <Pressable
            onPress={() => {
              LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
              setShowEx((v) => !v);
            }}
            accessibilityRole="button"
            accessibilityState={{ expanded: showEx }}
            style={({ pressed }) => [s.exToggle, pressed && { opacity: 0.6 }]}
          >
            <Text style={s.exToggleText}>Examples ({word.examples.length})</Text>
            <Ionicons name={showEx ? 'chevron-up' : 'chevron-down'} size={18} color={c.muted} />
          </Pressable>
          {showEx &&
            word.examples.map((ex) => (
            <View key={ex.it} style={s.example}>
              <View style={{ flex: 1 }}>
                <Text style={s.exIt}>
                  {highlight(ex.it, word.it).map(({ part, hit }, i) => (
                    <Text key={i} style={hit ? s.hit : undefined}>
                      {part}
                    </Text>
                  ))}
                </Text>
                <Text style={s.exEn}>{ex.en}</Text>
              </View>
              <SpeakButton text={ex.it} size={20} />
            </View>
          ))}
        </View>
      )}
    </View>
  );
}

export function WordCard({ word }: { word: Word }) {
  const s = useStyles();
  const pos = [word.pos, word.pos === 'noun' && word.gender ? GENDER[word.gender] : null].filter(Boolean).join(' · ');
  return (
    <View style={s.card}>
      {(!!word.topic || !!word.pos) && (
        <View style={s.tags}>
          {!!word.topic && <Text style={s.tag}>{word.topic}</Text>}
          {!!pos && <Text style={s.pos}>{pos}</Text>}
        </View>
      )}
      <View style={s.row}>
        <View style={{ flexShrink: 1 }}>
          <Text style={s.it} maxFontSizeMultiplier={SCALE.display}>
            {word.it}
          </Text>
          {!!word.ipa && <Text style={s.ipa}>{word.ipa}</Text>}
        </View>
        <SpeakButton text={word.it} size={26} look="solid" />
      </View>
      <View style={s.divider} />
      <Text style={s.en} maxFontSizeMultiplier={SCALE.title}>
        {word.en}
      </Text>
      <WordDetails key={word.id} word={word} />
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  card: { backgroundColor: c.card, borderRadius: 28, paddingHorizontal: 22, paddingTop: 22, paddingBottom: 18, borderWidth: 1, borderColor: c.border },
  tags: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 22 },
  tag: { ...F.semibold, fontSize: 13, color: c.accent.purple.text, backgroundColor: c.accent.purple.soft, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, overflow: 'hidden' },
  pos: { ...F.regular, fontSize: 13, color: c.muted, fontStyle: 'italic', marginLeft: 4 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  it: { ...F.bold, fontSize: 40, lineHeight: 44, letterSpacing: -0.8, color: c.text },
  ipa: { ...F.regular, fontSize: 17, color: c.muted, marginTop: 4 },
  divider: { height: 1, backgroundColor: c.border, marginTop: 20, marginBottom: 18 },
  en: { ...F.semibold, fontSize: 26, letterSpacing: -0.26, color: c.text },
  enSmall: { ...F.semibold, fontSize: 20, color: c.text },
  meta: { ...F.regular, fontSize: 14, color: c.muted, marginTop: 2 },
  alt: { ...F.regular, fontSize: 15, color: c.muted, marginTop: 4 },
  forms: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 8, marginTop: 16 },
  form: { backgroundColor: c.surface, borderRadius: 14, paddingVertical: 8, paddingHorizontal: 10 },
  formLabel: { ...F.semibold, fontSize: 11, letterSpacing: 0.6, textTransform: 'uppercase', color: c.muted },
  formValue: { ...F.semibold, fontSize: 16, color: c.text, marginTop: 2 },
  examples: { marginTop: 20, gap: 8 },
  exToggle: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: c.surface, borderRadius: 14, paddingVertical: 10, paddingHorizontal: 14 },
  exToggleText: { ...F.semibold, fontSize: 14, color: c.muted },
  example: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: c.surface, borderRadius: 16, paddingVertical: 12, paddingHorizontal: 14 },
  exIt: { ...F.regular, fontSize: 16, color: c.text },
  hit: { ...F.bold, color: c.accent.purple.text },
  exEn: { ...F.regular, fontSize: 14, color: c.muted, marginTop: 2 },
}));
