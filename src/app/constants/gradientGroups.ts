/** The phone Gradients panel sorts the menu's entries into these groups. An entry is a family's id, or a gradient that is in no
 *  family. Every entry is in exactly one group (see gradientGroups.test.ts). */
export const GRADIENT_GROUPS: { id: string; label: string; items: string[] }[] = [
  { id: 'soft', label: 'Soft', items: ['caustics', 'curtains', 'iridescent', 'mesh', 'metaballs', 'noise', 'ramps', 'waves'] },
  { id: 'light', label: 'Light', items: ['attractor', 'bokeh', 'burst', 'embers', 'particles', 'ring'] },
  { id: 'pattern', label: 'Pattern', items: ['contour', 'julia', 'patterns', 'reaction-diffusion', 'shapes', 'voronoi'] },
  { id: 'depth', label: 'Depth', items: ['clouds', 'crystals', 'fractals', 'glass', 'globe', 'liquidmetal', 'model3d', 'pointcloud', 'prism', 'tunnel'] },
];

/** Where each entry's picture is in src/assets/gradient-pictures.webp: cells of 240 x 150, left to right, top to bottom. A family
 *  shows its first mode. A new picture goes at the end. */
export const GRADIENT_PICTURE_COLUMNS = 6;
export const GRADIENT_PICTURE_ORDER: string[] = [
  'attractor', 'bokeh', 'burst', 'caustics', 'contour', 'curtains', 'embers', 'glass',
  'globe', 'iridescent', 'julia', 'mesh', 'metaballs', 'noise', 'particles', 'patterns',
  'prism', 'ramps', 'reaction-diffusion', 'ring', 'shapes', 'tunnel', 'voronoi', 'waves',
  'clouds', 'crystals', 'liquidmetal', 'fractals', 'model3d', 'pointcloud',
];
