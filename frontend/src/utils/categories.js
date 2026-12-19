export const CATEGORY_LABELS = {
  Voice: 'Audio & Voice',
  Music: 'Music & Song'
};

export const categoryLabel = (category) => CATEGORY_LABELS[category] || category || '';
