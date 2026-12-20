// Original reflection prompts for the sample deck. Keep curated API descriptions.
const major = [
  'The first step is an act of curiosity. What would you try if you could be a beginner again?',
  'You already have tools to make something happen. Which one have you been overlooking?',
  'Give a quiet impression time to surface. What have you sensed but not yet put into words?',
  'Growth needs care and room. What small comfort could you offer yourself or someone else today?',
  'Structure can bring steadiness. Which boundary would make a difficult decision easier?',
  'A tradition can offer a starting point. Which lesson from a teacher still guides you?',
  'A choice can reveal what matters most. Where do your actions and your values agree?',
  'Two forces pull in different directions. What would help you keep a steady course?',
  'Gentleness can take courage. Where could patience change the outcome?',
  'Step away from the noise for a moment. Which thought keeps returning in the quiet?',
  'Circumstances turn. What can you influence as this cycle changes?',
  'Consider both sides of a decision. Whose perspective have you yet to hear?',
  'Pausing can reveal another angle. Which assumption could you set aside for a day?',
  'An ending can mark a transition. What are you ready to leave behind?',
  'Balance often comes from small adjustments. What could you add or take away?',
  'Name a habit that has begun to feel automatic. Where is there still room to choose?',
  'A sudden change can expose an old assumption. What still feels solid underneath it?',
  'Hope can return quietly. Which small sign of progress deserves your attention?',
  'In uncertain light, imagination fills in gaps. What do you know, and what are you guessing?',
  'Joy is worth noticing. What has felt effortless or playful lately?',
  'A moment of reflection invites a fresh decision. What would you do differently with what you know now?',
  'A cycle is closing. What would you like to celebrate before beginning again?',
];
const suits = {
  Cups: ['connection', 'Who could you reach out to?'],
  Pentacles: ['practical resources', 'What can you put to use today?'],
  Swords: [
    'thought and communication',
    'Which words would make your position clearer?',
  ],
  Wands: ['creative energy', 'What would you like to set in motion?'],
};
const ranks = {
  1: 'a new opening',
  2: 'a choice between two possibilities',
  3: 'the rewards of working together',
  4: 'the balance between rest and routine',
  5: 'tension and adjustment',
  6: 'an exchange of support',
  7: 'the need to reassess',
  8: 'the momentum of change',
  9: 'the final stretch of an effort',
  10: 'the consequences of a completed cycle',
  Page: 'the curiosity of a learner',
  Knight: 'the impulse to act',
  Queen: 'the care it takes to nurture growth',
  King: 'the responsibility of leadership',
};
export function cardNote(card) {
  if (
    card.description &&
    !card.description.includes('symbolizes key aspects of the human journey')
  )
    return card.description;
  if (card.isMajorArcana && major[card.number]) return major[card.number];
  const [rank, suit] = (card.name || '').split(' of ');
  if (ranks[rank] && suits[suit])
    return (
      'In matters of ' +
      suits[suit][0] +
      ', this card draws attention to ' +
      ranks[rank] +
      '. ' +
      suits[suit][1]
    );
  return card.description || 'A description is unavailable for this card.';
}
