export type CalmMoodId =
  | 'long-day'
  | 'quiz-nerves'
  | 'need-spark'
  | 'late-night'
  | 'quiet-gratitude'
  | 'morning-clarity'
  | 'doubt-courage'
  | 'solitude-wonder'
  | 'focus-flow'
  | 'letting-go';

export interface CalmMoodMeta {
  id: CalmMoodId;
  label: string;
  tagline: string;
  accentClass: string;
}

export interface CalmQuoteItem {
  text: string;
  author: string;
}

export interface CalmQuoteEntry extends CalmQuoteItem {
  mood: CalmMoodId;
}

export const CALM_MOODS: CalmMoodMeta[] = [
  {
    id: 'long-day',
    label: 'Tired / Long Day',
    tagline: 'Permission to slow down and set the weight down.',
    accentClass: 'border-sky-400/50 bg-sky-500/15 text-sky-200',
  },
  {
    id: 'quiz-nerves',
    label: 'Before a Quiz',
    tagline: 'Steady your pulse and trust your preparation.',
    accentClass: 'border-amber-400/50 bg-amber-500/15 text-amber-200',
  },
  {
    id: 'need-spark',
    label: 'Need Motivation',
    tagline: 'Quiet momentum and enduring resolve.',
    accentClass: 'border-emerald-400/50 bg-emerald-500/15 text-emerald-200',
  },
  {
    id: 'late-night',
    label: 'Late Night Calm',
    tagline: 'Soft thoughts for the quiet hours.',
    accentClass: 'border-indigo-400/50 bg-indigo-500/15 text-indigo-200',
  },
  {
    id: 'quiet-gratitude',
    label: 'Peaceful Reset',
    tagline: 'Gentle grounding in what is already enough.',
    accentClass: 'border-rose-400/50 bg-rose-500/15 text-rose-200',
  },
  {
    id: 'morning-clarity',
    label: 'Quiet Dawn',
    tagline: 'Fresh perspective at the opening of a day.',
    accentClass: 'border-orange-300/50 bg-orange-500/15 text-orange-200',
  },
  {
    id: 'doubt-courage',
    label: 'Overcoming Doubt',
    tagline: 'Courage when the path ahead feels uncertain.',
    accentClass: 'border-violet-400/50 bg-violet-500/15 text-violet-200',
  },
  {
    id: 'solitude-wonder',
    label: 'Solitude & Wonder',
    tagline: 'Awe in nature, science, and the vastness above.',
    accentClass: 'border-teal-400/50 bg-teal-500/15 text-teal-200',
  },
  {
    id: 'focus-flow',
    label: 'Deep Focus',
    tagline: 'Clear the noise and enter unhurried attention.',
    accentClass: 'border-cyan-400/50 bg-cyan-500/15 text-cyan-200',
  },
  {
    id: 'letting-go',
    label: 'Letting Go',
    tagline: 'Release what lies beyond your reach.',
    accentClass: 'border-slate-300/45 bg-slate-400/15 text-slate-200',
  },
];

export const CALM_QUOTES_BY_MOOD: Record<CalmMoodId, CalmQuoteItem[]> = {
  'long-day': [
    {
      text: 'Finish each day and be done with it. You have done what you could.',
      author: 'Ralph Waldo Emerson',
    },
    {
      text: 'A calm and modest life brings more happiness than the pursuit of success combined with constant restlessness.',
      author: 'Albert Einstein',
    },
    {
      text: 'Almost everything will work again if you unplug it for a few minutes, including you.',
      author: 'Anne Lamott',
    },
    {
      text: 'Rest is not idleness, and to lie sometimes on the grass under trees on a summer’s day is by no means a waste of time.',
      author: 'John Lubbock',
    },
    {
      text: 'Smile, breathe, and go slowly.',
      author: 'Thich Nhat Hanh',
    },
    {
      text: 'Tension is who you think you should be. Relaxation is who you are.',
      author: 'Chinese Proverb',
    },
    {
      text: 'It is not enough to be busy; so are the ants. The question is: what are we busy about?',
      author: 'Henry David Thoreau',
    },
    {
      text: 'In the midst of winter, I found there was, within me, an invincible summer.',
      author: 'Albert Camus',
    },
    {
      text: 'Give your stress wings and let it fly away.',
      author: 'Terri Guillemets',
    },
    {
      text: 'Come forth into the light of things, let nature be your teacher.',
      author: 'William Wordsworth',
    },
    {
      text: 'No matter how much falls on us, we keep plowing ahead. That’s the only way to keep the roads clear.',
      author: 'Greg Kincaid',
    },
    {
      text: 'Sometimes the most productive thing you can do is relax.',
      author: 'Mark Black',
    },
  ],

  'quiz-nerves': [
    {
      text: 'Luck is what happens when preparation meets opportunity.',
      author: 'Seneca',
    },
    {
      text: 'Nothing in life is to be feared, it is only to be understood. Now is the time to understand more, so that we may fear less.',
      author: 'Marie Curie',
    },
    {
      text: 'You have power over your mind—not outside events. Realize this, and you will find strength.',
      author: 'Marcus Aurelius',
    },
    {
      text: 'We suffer more often in imagination than in reality.',
      author: 'Seneca',
    },
    {
      text: 'Never let the future disturb you. You will meet it, if you have to, with the same weapons of reason which today arm you against the present.',
      author: 'Marcus Aurelius',
    },
    {
      text: 'Start where you are. Use what you have. Do what you can.',
      author: 'Arthur Ashe',
    },
    {
      text: 'You gain strength, courage, and confidence by every experience in which you really stop to look fear in the face.',
      author: 'Eleanor Roosevelt',
    },
    {
      text: 'I never lose. I either win or learn.',
      author: 'Nelson Mandela',
    },
    {
      text: 'Feelings come and go like clouds in a windy sky. Conscious breathing is my anchor.',
      author: 'Thich Nhat Hanh',
    },
    {
      text: 'Between stimulus and response there is a space. In that space is our power to choose our response.',
      author: 'Viktor E. Frankl',
    },
    {
      text: 'Empty your mind, be formless, shapeless—like water.',
      author: 'Bruce Lee',
    },
    {
      text: 'Trust yourself. You know more than you think you do.',
      author: 'Benjamin Spock',
    },
  ],

  'need-spark': [
    {
      text: 'It does not matter how slowly you go as long as you do not stop.',
      author: 'Confucius',
    },
    {
      text: 'It always seems impossible until it’s done.',
      author: 'Nelson Mandela',
    },
    {
      text: 'You can’t cross the sea merely by standing and staring at the water.',
      author: 'Rabindranath Tagore',
    },
    {
      text: 'What lies behind us and what lies before us are tiny matters compared to what lies within us.',
      author: 'Ralph Waldo Emerson',
    },
    {
      text: 'The journey of a thousand miles begins with a single step.',
      author: 'Lao Tzu',
    },
    {
      text: 'We are what we repeatedly do. Excellence, then, is not an act, but a habit.',
      author: 'Will Durant',
    },
    {
      text: 'Somewhere, something incredible is waiting to be known.',
      author: 'Carl Sagan',
    },
    {
      text: 'In the middle of difficulty lies opportunity.',
      author: 'Albert Einstein',
    },
    {
      text: 'Go confidently in the direction of your dreams. Live the life you have imagined.',
      author: 'Henry David Thoreau',
    },
    {
      text: 'Nothing can dim the light which shines from within.',
      author: 'Maya Angelou',
    },
    {
      text: 'Our greatest glory is not in never falling, but in rising every time we fall.',
      author: 'Confucius',
    },
    {
      text: 'Study hard what interests you the most in the most undisciplined, irreverent and original manner possible.',
      author: 'Richard Feynman',
    },
  ],

  'late-night': [
    {
      text: 'Silence is a source of great strength.',
      author: 'Lao Tzu',
    },
    {
      text: 'Quiet the mind, and the soul will speak.',
      author: 'Ma Jaya Sati Bhagavati',
    },
    {
      text: 'Dwell on the beauty of life. Watch the stars, and see yourself running with them.',
      author: 'Marcus Aurelius',
    },
    {
      text: 'Clouds come floating into my life, no longer to carry rain or usher storm, but to add color to my sunset sky.',
      author: 'Rabindranath Tagore',
    },
    {
      text: 'Even the darkest night will end and the sun will rise.',
      author: 'Victor Hugo',
    },
    {
      text: 'Every day is a journey, and the journey itself is home.',
      author: 'Matsuo Bashō',
    },
    {
      text: 'To the mind that is still, the whole universe surrenders.',
      author: 'Lao Tzu',
    },
    {
      text: 'When all is said and done, the weather and love are the two elements about which one can never be sure.',
      author: 'Alice Hoffman',
    },
    {
      text: 'Look up at the stars and not down at your feet. Try to make sense of what you see, and wonder about what makes the universe exist.',
      author: 'Stephen Hawking',
    },
    {
      text: 'There is a calmness to a life lived in gratitude, a quiet joy.',
      author: 'Ralph H. Blum',
    },
    {
      text: 'Silence is a true friend who never betrays.',
      author: 'Confucius',
    },
    {
      text: 'Peace comes from within. Do not seek it without.',
      author: 'Gautama Buddha',
    },
  ],

  'quiet-gratitude': [
    {
      text: 'When you arise in the morning, think of what a precious privilege it is to be alive—to breathe, to think, to enjoy, to love.',
      author: 'Marcus Aurelius',
    },
    {
      text: 'He who knows that enough is enough will always have enough.',
      author: 'Lao Tzu',
    },
    {
      text: 'The present moment is filled with joy and happiness. If you are attentive, you will see it.',
      author: 'Thich Nhat Hanh',
    },
    {
      text: 'Let your life lightly dance on the edges of Time like dew on the tip of a leaf.',
      author: 'Rabindranath Tagore',
    },
    {
      text: 'Forever is composed of nows.',
      author: 'Emily Dickinson',
    },
    {
      text: 'Gratitude turns what we have into enough.',
      author: 'Aesop',
    },
    {
      text: 'Wealth consists not in having great possessions, but in having few wants.',
      author: 'Epictetus',
    },
    {
      text: 'Walk as if you are kissing the Earth with your feet.',
      author: 'Thich Nhat Hanh',
    },
    {
      text: 'Enjoy the little things, for one day you may look back and realize they were the big things.',
      author: 'Robert Brault',
    },
    {
      text: 'Keep your face always toward the sunshine—and shadows will fall behind you.',
      author: 'Walt Whitman',
    },
    {
      text: 'Heaven is under our feet as well as over our heads.',
      author: 'Henry David Thoreau',
    },
    {
      text: 'Tell me, what is it you plan to do with your one wild and precious life?',
      author: 'Mary Oliver',
    },
  ],

  'morning-clarity': [
    {
      text: 'Write it on your heart that every day is the best day in the year.',
      author: 'Ralph Waldo Emerson',
    },
    {
      text: 'Begin at once to live, and count each separate day as a separate life.',
      author: 'Seneca',
    },
    {
      text: 'Faith is the bird that feels the light when the dawn is still dark.',
      author: 'Rabindranath Tagore',
    },
    {
      text: 'Every morning brings new potential, but if you dwell on the misfortunes of the day before, you tend to overlook tremendous opportunities.',
      author: 'Harvey Mackay',
    },
    {
      text: 'Learn from yesterday, live for today, hope for tomorrow. The important thing is not to stop questioning.',
      author: 'Albert Einstein',
    },
    {
      text: 'Live in the present, launch yourself on every wave, find your eternity in each moment.',
      author: 'Henry David Thoreau',
    },
    {
      text: 'Each morning we are born again. What we do today is what matters most.',
      author: 'Jack Kornfield',
    },
    {
      text: 'There was never a night or a problem that could defeat sunrise or hope.',
      author: 'Bernard Williams',
    },
    {
      text: 'Adopt the pace of nature: her secret is patience.',
      author: 'Ralph Waldo Emerson',
    },
    {
      text: 'Hope is the thing with feathers that perches in the soul.',
      author: 'Emily Dickinson',
    },
    {
      text: 'An early-morning walk is a blessing for the whole day.',
      author: 'Henry David Thoreau',
    },
    {
      text: 'First say to yourself what you would be; and then do what you have to do.',
      author: 'Epictetus',
    },
  ],

  'doubt-courage': [
    {
      text: 'Be patient toward all that is unsolved in your heart and try to love the questions themselves.',
      author: 'Rainer Maria Rilke',
    },
    {
      text: 'Let everything happen to you: beauty and terror. Just keep going. No feeling is final.',
      author: 'Rainer Maria Rilke',
    },
    {
      text: 'The wound is the place where the Light enters you.',
      author: 'Rumi',
    },
    {
      text: 'Do not go where the path may lead, go instead where there is no path and leave a trail.',
      author: 'Ralph Waldo Emerson',
    },
    {
      text: 'I would rather have questions that can’t be answered than answers that can’t be questioned.',
      author: 'Richard Feynman',
    },
    {
      text: 'He who is brave is free.',
      author: 'Seneca',
    },
    {
      text: 'Difficulties strengthen the mind, as labor does the body.',
      author: 'Seneca',
    },
    {
      text: 'Out of suffering have emerged the strongest souls; the most massive characters are seared with scars.',
      author: 'Khalil Gibran',
    },
    {
      text: 'Do one thing every day that scares you.',
      author: 'Eleanor Roosevelt',
    },
    {
      text: 'The only true wisdom is in knowing you know nothing.',
      author: 'Socrates',
    },
    {
      text: 'You cannot swim for new horizons until you have courage to lose sight of the shore.',
      author: 'William Faulkner',
    },
    {
      text: 'When you come out of the storm, you won’t be the same person who walked in.',
      author: 'Haruki Murakami',
    },
  ],

  'solitude-wonder': [
    {
      text: 'Look deep into nature, and then you will understand everything better.',
      author: 'Albert Einstein',
    },
    {
      text: 'In every walk with nature one receives far more than he seeks.',
      author: 'John Muir',
    },
    {
      text: 'The cosmos is within us. We are made of star-stuff.',
      author: 'Carl Sagan',
    },
    {
      text: 'The clearest way into the Universe is through a forest wilderness.',
      author: 'John Muir',
    },
    {
      text: 'All of humanity’s problems stem from man’s inability to sit quietly in a room alone.',
      author: 'Blaise Pascal',
    },
    {
      text: 'Attention is the beginning of devotion.',
      author: 'Mary Oliver',
    },
    {
      text: 'Forget not that the earth delights to feel your bare feet and the winds long to play with your hair.',
      author: 'Khalil Gibran',
    },
    {
      text: 'Keep some room in your heart for the unimaginable.',
      author: 'Mary Oliver',
    },
    {
      text: 'For small creatures such as we the vastness is bearable only through love.',
      author: 'Carl Sagan',
    },
    {
      text: 'What a strange machine man is! You fill him with bread, wine, fish, and radishes, and out comes sighs, laughter, and dreams.',
      author: 'Nikos Kazantzakis',
    },
    {
      text: 'If I have seen further it is by standing on the shoulders of Giants.',
      author: 'Isaac Newton',
    },
    {
      text: 'There is a pleasure in the pathless woods, there is a rapture on the lonely shore.',
      author: 'Lord Byron',
    },
  ],

  'focus-flow': [
    {
      text: 'Simplicity is the ultimate sophistication.',
      author: 'Leonardo da Vinci',
    },
    {
      text: 'Learning never exhausts the mind.',
      author: 'Leonardo da Vinci',
    },
    {
      text: 'Nature does not hurry, yet everything is accomplished.',
      author: 'Lao Tzu',
    },
    {
      text: 'Knowing yourself is the beginning of all wisdom.',
      author: 'Aristotle',
    },
    {
      text: 'Knowing others is intelligence; knowing yourself is true wisdom.',
      author: 'Lao Tzu',
    },
    {
      text: 'You cannot teach a man anything; you can only help him find it within himself.',
      author: 'Galileo Galilei',
    },
    {
      text: 'Do not seek to follow in the footsteps of the wise; seek what they sought.',
      author: 'Matsuo Bashō',
    },
    {
      text: 'The soul becomes dyed with the color of its thoughts.',
      author: 'Marcus Aurelius',
    },
    {
      text: 'Concentrate all your thoughts upon the work at hand. The sun’s rays do not burn until brought to a focus.',
      author: 'Alexander Graham Bell',
    },
    {
      text: 'Patience is bitter, but its fruit is sweet.',
      author: 'Aristotle',
    },
    {
      text: 'Let yourself be silently drawn by the strange pull of what you really love. It will not lead you astray.',
      author: 'Rumi',
    },
    {
      text: 'One never notices what has been done; one can only see what remains to be done.',
      author: 'Marie Curie',
    },
  ],

  'letting-go': [
    {
      text: 'It is not what happens to you, but how you react to it that matters.',
      author: 'Epictetus',
    },
    {
      text: 'When I let go of what I am, I become what I might be.',
      author: 'Lao Tzu',
    },
    {
      text: 'Make the best use of what is in your power, and take the rest as it happens.',
      author: 'Epictetus',
    },
    {
      text: 'Try not to resist the changes that come your way. Instead, let life live through you.',
      author: 'Rumi',
    },
    {
      text: 'You may not control all the events that happen to you, but you can decide not to be reduced by them.',
      author: 'Maya Angelou',
    },
    {
      text: 'When we are no longer able to change a situation, we are challenged to change ourselves.',
      author: 'Viktor E. Frankl',
    },
    {
      text: 'Don’t grieve. Anything you lose comes round in another form.',
      author: 'Rumi',
    },
    {
      text: 'Every new beginning comes from some other beginning’s end.',
      author: 'Seneca',
    },
    {
      text: 'Arrange whatever pieces come your way.',
      author: 'Virginia Woolf',
    },
    {
      text: 'Grant me the serenity to accept the things I cannot change, courage to change the things I can, and wisdom to know the difference.',
      author: 'Reinhold Niebuhr',
    },
    {
      text: 'No man ever steps in the same river twice, for it’s not the same river and he’s not the same man.',
      author: 'Heraclitus',
    },
    {
      text: 'What you seek is seeking you.',
      author: 'Rumi',
    },
  ],
};

export const ALL_CALM_QUOTES: CalmQuoteEntry[] = (
  Object.keys(CALM_QUOTES_BY_MOOD) as CalmMoodId[]
).flatMap((mood) =>
  CALM_QUOTES_BY_MOOD[mood].map((item) => ({
    mood,
    text: item.text,
    author: item.author,
  }))
);
