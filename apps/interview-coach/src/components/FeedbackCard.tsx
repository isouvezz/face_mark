import React from 'react';
import type { FeedbackItem } from '@face-mark/interview-coach';

const CATEGORY_ICONS: Record<string, string> = {
  'eye-contact': '\u{1F441}',
  'head-stability': '\u{1F5FF}',
  'facial-tension': '\u{1F610}',
  'voice-volume': '\u{1F50A}',
  'speaking-pace': '\u{23F1}',
  'pauses': '\u{23F8}',
  'pitch-stability': '\u{1F3B5}',
};

interface FeedbackCardProps {
  item: FeedbackItem;
}

export function FeedbackCardComponent({ item }: FeedbackCardProps): React.JSX.Element {
  const icon = CATEGORY_ICONS[item.category] ?? '\u{2139}';

  return (
    <div className="feedback-card">
      <div className={`feedback-icon ${item.level}`}>
        {icon}
      </div>
      <div>
        <div className="feedback-observation">{item.observation}</div>
        <div className="feedback-suggestion">{item.suggestion}</div>
      </div>
    </div>
  );
}
