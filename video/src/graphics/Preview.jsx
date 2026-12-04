import React from 'react';
import { Series } from 'remotion';
import * as G from './index.js';

const ORDER = ['DotsCount', 'SearchPill', 'ScoreReveal', 'MatchRows', 'ProfitRoll', 'EndCard'];
export const PreviewFrames = ORDER.reduce((n, k) => n + G[`${k}Frames`], 0);
export const Preview = () => (
  <Series>
    {ORDER.map((k) => {
      const C = G[k];
      return (
        <Series.Sequence key={k} durationInFrames={G[`${k}Frames`]}>
          <C />
        </Series.Sequence>
      );
    })}
  </Series>
);
