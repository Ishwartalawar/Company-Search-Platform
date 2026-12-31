import React from 'react';
import { splitHighlightSegments } from '../utils/highlight';

interface HighlightTextProps {
  text: string;
  terms: string[];
  className?: string;
}

/**
 * Safely highlights matched substrings using React nodes (no dangerouslySetInnerHTML).
 */
export const HighlightText: React.FC<HighlightTextProps> = ({ text, terms, className }) => {
  const segments = splitHighlightSegments(text, terms);
  return (
    <span className={className}>
      {segments.map((seg, idx) =>
        seg.highlighted ? <mark key={idx}>{seg.text}</mark> : <React.Fragment key={idx}>{seg.text}</React.Fragment>
      )}
    </span>
  );
};
