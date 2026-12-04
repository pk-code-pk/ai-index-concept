import React from 'react';
import { Composition } from 'remotion';
import { Launch, TOTAL } from './Launch.jsx';
import { Preview, PreviewFrames } from './graphics/Preview.jsx';
export const Root = () => (
  <>
    <Composition id="Launch" component={Launch} durationInFrames={TOTAL} fps={30} width={1920} height={1080} />
    <Composition id="GraphicsPreview" component={Preview} durationInFrames={PreviewFrames} fps={30} width={1920} height={1080} />
  </>
);
