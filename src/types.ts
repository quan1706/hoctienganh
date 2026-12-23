export type PartOfSpeech = 'Noun' | 'Verb' | 'Adjective' | 'Adverb';

export interface VocabItem {
  id: string;
  word: string;
  ipa?: string;
  type: string;
  meaning: string;
  collocation?: string;
  example?: string;
}

export interface GrammarPassage {
  id: string;
  sectionTitle?: string;
  directions?: string;
  leadIn: string;
  headerLines?: string[];
  paragraphs: string[];
}

export interface GrammarQuestion {
  id: string;
  sentence: string;
  options: string[];
  answerIndex: number;
  explanation: string;
  grammarTag: string;
  kind?: 'part5' | 'part6' | 'verb_form' | 'word_choice';
  needsAnswerReview?: boolean;
  passageId?: string;
  blankNumber?: number;
  fillTemplate?: string;
  fillPrompt?: string;
  acceptedAnswers?: string[][];
}

export interface PosItem {
  id: string;
  word: string;
  partOfSpeech: PartOfSpeech;
  suffix?: string;
  meaning: string;
}

export interface IpaItem {
  id: string;
  word: string;
  ipa: string;
  syllables: number;
  stress: string;
  distractors: string[];
  meaning?: string;
}

export interface GrammarContrastPair {
  wrong: string;
  right: string;
  tip?: string;
}

export interface GrammarQuickCheck {
  id: string;
  prompt: string;
  options: [string, string];
  answerIndex: 0 | 1;
  why: string;
}

export interface VisualBucketChip {
  word: string;
  speakText?: string;
  icon: string;
  tag: string;
  wrong: string;
  right: string;
  note: string;
}

export interface VisualBucketColumn {
  label: string;
  badge: string;
  tone: 'mint' | 'amber' | 'purple' | 'rose';
  rules: string[];
  samples: string[];
}

export interface VisualBucketsBlock {
  visualType: 'buckets';
  columns: VisualBucketColumn[];
  interactiveChips?: VisualBucketChip[];
  formulaBanner?: {
    icon: string;
    parts: string[];
    caption: string;
  };
}

export interface VisualSoundItem {
  phrase: string;
  speakText: string;
  eyeSees: string;
  earHears: string;
  verdict: string;
  tone: 'mint' | 'purple';
}

export interface VisualTimelineStep {
  icon: string;
  badge: string;
  example: string;
  speakText?: string;
  caption: string;
  tone?: 'mint' | 'purple' | 'amber' | 'rose';
}

export interface VisualSoundPairsBlock {
  visualType: 'sound-pairs';
  ruleHeadline?: string;
  items?: VisualSoundItem[];
  steps?: VisualTimelineStep[];
}

export interface VisualMatrixCell {
  keyword: string;
  example: string;
  speakText?: string;
  subnote?: string;
}

export interface VisualMatrixRow {
  rowLabel: string;
  moodIcon: string;
  levelPct: number;
  gaugeTone: 'mint' | 'rose' | 'amber';
  cells: [VisualMatrixCell, VisualMatrixCell];
}

export interface VisualSpotlightCard {
  icon: string;
  badge?: string;
  prefix: string;
  focusWord: string;
  verb: string;
  example?: string;
  speakText?: string;
  meaning: string;
  tone: 'mint' | 'purple' | 'amber';
}

export interface VisualMatrix2x2Block {
  visualType: 'matrix-2x2';
  colHeaders?: [string, string];
  rows?: VisualMatrixRow[];
  spotlights?: VisualSpotlightCard[];
}

export interface VisualShelfToken {
  icon: string;
  label: string;
  status: 'origin' | 'target' | 'group' | 'idle';
}

export interface VisualShelfScenario {
  id: string;
  tabLabel: string;
  contextDesc: string;
  framedBox?: boolean;
  tokens: VisualShelfToken[];
  rules: Array<{
    keyword: string;
    pattern: string;
    example: string;
    speakText?: string;
  }>;
}

export interface VisualEquationPill {
  badge?: string;
  left: string;
  plus: string;
  result: string;
  example: string;
  speakText?: string;
}

export interface VisualShelfToggleBlock {
  visualType: 'shelf-toggle';
  scenarios?: VisualShelfScenario[];
  equations?: VisualEquationPill[];
}

export interface VisualContrastBlock {
  visualType: 'contrast';
  pills: Array<{
    icon: string;
    label: string;
    formula: string;
    example: string;
  }>;
}

export type GrammarVisualConfig =
  | VisualBucketsBlock
  | VisualSoundPairsBlock
  | VisualMatrix2x2Block
  | VisualShelfToggleBlock
  | VisualContrastBlock;

export interface GrammarNote {
  title: string;
  summary: string;
  examples?: string[];
  visual?: GrammarVisualConfig;
  contrasts?: GrammarContrastPair[];
  quickChecks?: GrammarQuickCheck[];
}

export interface UnitData {
  id: string;
  title: string;
  subtitle: string;
  badge: string;
  color: string;
  description: string;
  vocab: VocabItem[];
  grammar: GrammarQuestion[];
  grammarPassages?: GrammarPassage[];
  extensionTitle?: string;
  extensionDirections?: string;
  posItems: PosItem[];
  ipaItems: IpaItem[];
  grammarNotes: GrammarNote[];
  isCustom?: boolean;
}

export type PetType = 'mochi' | 'corgi' | 'bunny';
export type PetMood = 'happy' | 'excited' | 'hungry' | 'sleepy' | 'thinking';

export type PetSocketId = 'socketHeadTop' | 'socketFace' | 'socketNeck' | 'socketBack';
export type ShopCategory = 'head_face' | 'neck' | 'outfit_back';
export type ItemRarity = 'common' | 'rare' | 'epic';
export type EquippedItemsMap = Partial<Record<PetSocketId, string | null>>;

export interface ShopItem {
  id: string;
  name: string;
  price: number;
  emoji: string;
  description: string;
  category: ShopCategory;
  socket: PetSocketId;
  rarity: ItemRarity;
  accentColor?: string;
}

export interface PetState {
  petType: PetType;
  name: string;
  xp: number;
  level: number;
  coins: number;
  snacks: number;
  hunger: number; // 0 to 100
  streak: number;
  lastPlayedDate: string;
  equippedHat: string | null;
  equippedItems?: EquippedItemsMap;
  ownedItems: string[];
  totalAnswered: number;
  totalCorrect: number;
}

export interface SrsEntry {
  box: number; // 1 to 5
  correct: number;
  wrong: number;
  lastReviewed: number;
  nextReview: number;
}

export type SrsRating = 'again' | 'hard' | 'good';

export type SrsMap = Record<string, SrsEntry>;

export interface FishdexRecord {
  count: number;
  lastWord: string;
  lastMeaning: string;
  unlockedAt: number;
}

export type FishdexMap = Record<string, FishdexRecord>;

export type MinigameType = 'vocab' | 'pos' | 'grammar' | 'ipa' | 'fishing' | 'plane';
