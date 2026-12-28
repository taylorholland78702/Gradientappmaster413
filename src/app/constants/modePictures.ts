/** Where each mode's picture is in its family's file, src/assets/mode-pictures/<family>.webp: cells of 240 x 150, left to right, top
 *  to bottom. A family's file is only fetched when its modes are opened. A new mode's picture goes at the end. */
export const MODE_PICTURE_COLUMNS = 4;
export const MODE_PICTURE_ORDER: Record<string, string[]> = {
  metaballs: ['lava-lamp', 'orb', 'colony', 'softcells', 'metasplit', 'bubbles', 'oilcells', 'liquidlight'],
  contour: ['contour', 'topographic', 'automata', 'squircles', 'pastelmaze', 'strata'],
  iridescent: ['iridescent', 'holographic', 'chains', 'gradstripes', 'satin', 'cloth'],
  ring: ['eclipse', 'vortex', 'shells', 'dotrings', 'orbits', 'ripples', 'discoballs', 'gyro', 'orbitgrid', 'arccells', 'splitrings', 'halfmoons', 'breathingorb', 'orbfield', 'epicycle', 'phyllo', 'wake', 'dandelion', 'parasite', 'anemone'],
  globe: ['globe', 'globedots', 'globewire', 'globecheck', 'planet', 'globemirror', 'globecraters', 'globecontour', 'ptsphere', 'pttorus', 'fibsphere', 'armillary'],
  mesh: ['mesh', 'flow-mesh', 'drape', 'growth', 'growthink', 'meshweave', 'glyphfield', 'glyphtiles'],
  waves: ['waves', 'ribbon', 'bands', 'lozenges', 'specbars', 'specscope', 'ptvase', 'dotdissolve'],
  patterns: ['tiling', 'truchet', 'grid', 'windmill', 'warpgrid', 'petaltiles', 'echostack', 'overlapdots', 'linemaze', 'isogrid', 'capsulestack', 'litcaps'],
  ramps: ['angle', 'radial', 'washes', 'colorblocks', 'shearquad', 'fanfold', 'softbarrel', 'gzhelbrush', 'wirereveal', 'facetdrift'],
  noise: ['noise', 'flowlines', 'inkplume', 'inkblots', 'smoke', 'marble'],
  bokeh: ['bokeh', 'bokehhex', 'bokehring', 'bokehclear', 'starfield', 'constellation'],
  burst: ['radial-burst', 'rays', 'urchin', 'paperwires', 'specring', 'rosecurves', 'beams', 'particlering', 'overlaprosette', 'sawswirl', 'brushbloom', 'beadspokes', 'lightrails', 'prismspokes'],
  curtains: ['curtains', 'edge-glow', 'sprouts', 'curtainrain', 'dotmandala', 'slice', 'blinds', 'terrace', 'tullecurtain', 'crossstitch'],
  prism: ['prism', 'spectral', 'isoblocks', 'prismfold', 'scales', 'shards', 'crumple', 'skyline'],
  tunnel: ['tunnel', 'corridor', 'wormhole', 'horizon', 'linefield', 'wires', 'beadcorridor', 'hextunnel', 'contentcorridor', 'contentdrum'],
  lasers: ['laserfans', 'lasersheets'],
  smoke3d: ['smokecolumn', 'smokeburst'],
  crystals: ['crystalcluster', 'crystalcave'],
  liquidmetal: ['metalblobs', 'metalsea'],
  fractals: ['fractalbulb', 'fractalhalls'],
  clouds: ['cloudsunrise', 'cloudstorm'],
  glass: ['glass', 'mercury', 'discs', 'glassdrops', 'pearlblob', 'lenses', 'glassblob', 'bubblering', 'frost', 'glassbricks'],
};
