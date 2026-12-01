import { useState } from 'react';

export function useThinFilmState() {
  const [thinFilmMode, setThinFilmMode] = useState<'edges' | 'full'>('edges');
  const [thinFilmStrength, setThinFilmStrength] = useState(0.6);
  const [thinFilmScale, setThinFilmScale] = useState(1);

  return {
    thinFilmMode,
    setThinFilmMode,
    thinFilmStrength,
    setThinFilmStrength,
    thinFilmScale,
    setThinFilmScale,
  };
}
