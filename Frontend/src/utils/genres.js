import { Guitar, Mic, Disc3, Music4, AudioWaveform, Piano, Drum, Radio } from 'lucide-react';

// Each genre gets one muted hue. It only appears in the genre's icon chip,
// so the color means "this genre" and the rest of the tile stays neutral.
export const GENRES = [
  { name: 'Rock',       query: 'rock',       icon: Guitar,        hue: '#e0663a', blurb: 'Guitars and big drums' },
  { name: 'Pop',        query: 'pop',        icon: Mic,           hue: '#e0609a', blurb: 'Hooks you can’t shake' },
  { name: 'Hip-Hop',    query: 'hiphop',     icon: Disc3,         hue: '#d9a441', blurb: 'Bars, beats and samples' },
  { name: 'Jazz',       query: 'jazz',       icon: Music4,        hue: '#5fb3a6', blurb: 'Swing and improvisation' },
  { name: 'Electronic', query: 'electronic', icon: AudioWaveform, hue: '#6c8cff', blurb: 'Synths and late nights' },
  { name: 'Classical',  query: 'classical',  icon: Piano,         hue: '#b49a7a', blurb: 'Orchestras and solo piano' },
  { name: 'R&B',        query: 'rnb',        icon: Radio,         hue: '#a78bdb', blurb: 'Smooth and soulful' },
  { name: 'Indie',      query: 'indie',      icon: Drum,          hue: '#8fb35f', blurb: 'Small labels, big ideas' },
];

export const MOODS = ['Workout', 'Late Night Coding', 'Rainy Evening', 'Morning Coffee', '90s Bollywood', 'Gym Motivation'];
