import { LiveQuizRoundType, LiveQuizTieBreakerQuestion } from '../types';

export function getDefaultRoundRules(type: LiveQuizRoundType): string {
  switch (type) {
    case 'general':
      return [
        '1. Direct question assigned to the active turn team with full initial timer (30s default).',
        '2. If unanswered or incorrect, the question passes clockwise/anticlockwise with reduced pass timers (20s → 15s → 10s).',
        '3. Direct answer awards Own Question Marks; passed answer awards Pass Marks.',
        '4. No negative marking on standard passable General questions.',
      ].join('\n');
    case 'audio-visual':
      return [
        '1. Media clue (image, audio, or video) is played on stage for the active turn team.',
        '2. Team answers within the primary timer for full Own Question Marks.',
        '3. If unable to answer, the media clue passes to subsequent teams for Pass Marks.',
      ].join('\n');
    case 'do-or-die':
      return [
        '1. Four multiple-choice options (A, B, C, D) are shown on stage.',
        '2. NON-PASSABLE: Once locked in, no other team can steal the question.',
        '3. Correct lock awards Right Marks; wrong lock deducts the Wrong Penalty.',
        '4. Teams may use 50:50 or +15s lifelines once per match if eligible.',
      ].join('\n');
    case 'buzzer':
      return [
        '1. Open-floor speed round — any eligible team may buzz first on their device or stage.',
        '2. Points depend on the Buzzer Hit tier (1st Hit, 2nd Hit, 3rd Hit...) configured for this round.',
        '3. Wrong answer applies the deduction penalty and locks that team out of re-buzzing on the current question.',
      ].join('\n');
    case 'hint-buzzer':
      return [
        '1. Sequential clues are revealed one by one; earlier clues carry higher point values.',
        '2. Any non-locked team may buzz during any clue stage.',
        '3. Wrong buzzes deduct points and lock out that team for the remaining clues of this question.',
      ].join('\n');
    case 'rapid-fire':
      return [
        '1. One team plays a 12-question sprint against a continuous countdown clock (60s default).',
        '2. Skipped questions enter a loop-back queue and reappear if time remains.',
        '3. Right answers score Right Marks; optional Wrong Deduction applies per wrong call.',
      ].join('\n');
    case 'gambling':
      return [
        '1. Active team chooses their risk vault: Silver (low risk), Gold (medium), or Diamond (high stakes).',
        '2. NON-PASSABLE: Correct answers win vault reward; wrong answers lose vault stakes.',
      ].join('\n');
    case 'choose-your-own':
      return [
        '1. Players vote/choose their preferred subject category on stage before opening the question.',
        '2. Questions follow General passing & scoring rules once the voted category draws a card.',
        '3. Teams may pass unanswered questions in the active turn direction.',
      ].join('\n');
    case 'group-question':
      return [
        '1. Simultaneous ALL-TEAM question (non-passable). Every team prepares their answer before time expires.',
        '2. Supports standard prompts, Match the Following grids, audio, and video clues.',
        '3. After time ends and the answer is shown, the Host awards points simultaneously to every team that got it right.',
      ].join('\n');
    default:
      return 'Follow standard DQR stage scoring and timer rules displayed by the host.';
  }
}

export const DEFAULT_TIE_BREAKER_BANK: LiveQuizTieBreakerQuestion[] = [
  {
    id: 'tb-def-1',
    question:
      'Sudden Death: What is the chemical symbol for Tungsten on the Periodic Table?',
    answer: 'W (Wolfram)',
  },
  {
    id: 'tb-def-2',
    question:
      'Sudden Death: Which mountain peak in Nepal was historically known as Peak XV before 1865?',
    answer: 'Mount Everest (Sagarmatha)',
  },
  {
    id: 'tb-def-3',
    question:
      'Sudden Death: Who was the first person to reach the South Pole in December 1911?',
    answer: 'Roald Amundsen',
  },
  {
    id: 'tb-def-4',
    question: 'Sudden Death: In computing, what does HTTP stand for?',
    answer: 'HyperText Transfer Protocol',
  },
  {
    id: 'tb-def-5',
    question:
      'Sudden Death: Which planet has the highest average surface temperature in our Solar System?',
    answer: 'Venus',
  },
];
