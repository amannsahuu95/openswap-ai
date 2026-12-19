export const MUSIC_TAGS = [
  {
    id: 'full-song',
    label: 'Full Song + Vocals',
    description: 'Generates complete songs with lyrics and sung vocals from a text prompt.'
  },
  {
    id: 'instrumental',
    label: 'Instrumental / Beats',
    description: 'Creates instrumentals, loops, beats, and backing tracks without vocals.'
  },
  {
    id: 'local-gpu',
    label: 'Local GPU',
    description: 'Runs locally on your own GPU instead of a paid cloud service.'
  },
  {
    id: 'commercial',
    label: 'Commercial Free',
    description: 'Permissive license that lets you release commercial music without subscription fees.'
  }
];

const normalize = (value) => String(value || '').trim().toLowerCase();

const ALT_TAG_MAP = {
  'ace-step': ['full-song', 'instrumental', 'local-gpu', 'commercial'],
  'yue (full-song ai)': ['full-song', 'local-gpu', 'commercial'],
  'diffrhythm': ['full-song', 'local-gpu', 'commercial'],
  'songgen': ['full-song', 'local-gpu', 'commercial'],
  'stable audio open': ['instrumental', 'local-gpu'],
  'meta musicgen': ['instrumental', 'local-gpu'],
  'audiocraft': ['instrumental', 'local-gpu'],
  'riffusion': ['instrumental', 'local-gpu', 'commercial'],
  'bark': ['local-gpu', 'commercial'],
  'magenta studio': ['instrumental', 'commercial']
};

export const getMusicTagIds = (alt) => ALT_TAG_MAP[normalize(alt?.name)] || [];

export const getMusicTagSummary = (alternatives = []) => {
  const namesByTag = new Map(MUSIC_TAGS.map((tag) => [tag.id, []]));
  (alternatives || []).forEach((alt) => {
    getMusicTagIds(alt).forEach((tagId) => {
      namesByTag.get(tagId)?.push(alt.name);
    });
  });
  return MUSIC_TAGS.map((tag) => {
    const names = namesByTag.get(tag.id) || [];
    return { ...tag, count: names.length, names };
  });
};
