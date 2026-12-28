import { drawRadial } from './drawRadial';
import { drawAngle } from './drawAngle';
import { drawWindmill } from './drawWindmill';
import { drawShapes } from './drawShapes';
import { drawNoise } from './drawNoise';
import { drawStyleFieldCPU } from './drawStyleFieldCPU';
import { drawTopographic } from './drawTopographic';
import { drawJulia } from './drawJulia';
import { drawGrid } from './drawGrid';
import { drawRadialBurst } from './drawRadialBurst';
import { drawVoronoi } from './drawVoronoi';
import { drawCaustics } from './drawCaustics';
import { drawLavaLamp } from './drawLavaLamp';
import { drawMarble } from './drawMarble';
import { drawMetaballs } from './drawMetaballs';
import { drawTruchet } from './drawTruchet';
import { drawNoiseGL, detectNoiseGLSupport } from './drawNoiseGL';
import { drawAngleGL, detectAngleGLSupport } from './drawAngleGL';
import { drawCausticsGL, detectCausticsGLSupport } from './drawCausticsGL';
import { drawMarbleGL, detectMarbleGLSupport } from './drawMarbleGL';
import { drawLavaLampGL, detectLavaLampGLSupport } from './drawLavaLampGL';
import { drawJuliaGL, detectJuliaGLSupport } from './drawJuliaGL';
import { drawMetaballsGL, detectMetaballsGLSupport } from './drawMetaballsGL';
import { drawTilingGL, detectTilingGLSupport } from './drawTilingGL';
import { drawTopographicGL, detectTopographicGLSupport } from './drawTopographicGL';
import { drawVoronoiGL, detectVoronoiGLSupport } from './drawVoronoiGL';
import { drawWindmillHelixGL, detectWindmillGLSupport } from './drawWindmillGL';
import { drawTiling } from './drawTiling';
import { drawStyleFieldGL, detectStyleFieldGLSupport, hasStyleFieldFailed, type StyleFieldId } from './drawStyleFieldGL';
import type { DrawCtx } from '../canvasDrawTypes';

// Lazily code-split the heaviest, least-often-selected gradients (large
// simulation-based implementations that are rarely anyone's first pick —
// Reaction-Diffusion, Fireworks, and Lightning in particular pull in a
// second GL variant module each) out of the main bundle instead of
// statically importing all 28 gradients' code up front. Each dynamic
// import() kicks off immediately below (not deferred until first actual
// selection) so the chunk has almost always already arrived by the time a
// user picks one of these — this is purely about shrinking the critical-
// path bundle/parse time, not about deferring real work. Until a chunk
// resolves, its lazy wrapper returns undefined (same as any other gradient
// draw fn returning nothing for a frame) rather than throwing.
function lazyGradient<T extends (P: DrawCtx) => CanvasGradient | undefined>(
  load: () => Promise<T>,
): (P: DrawCtx) => CanvasGradient | undefined {
  let impl: T | null = null;
  load().then((fn) => { impl = fn; });
  return (P) => (impl ? impl(P) : undefined);
}

const drawAttractorLazy = lazyGradient(() => import('./drawAttractor').then((m) => m.drawAttractor));
const drawParticlesLazy = lazyGradient(() => import('./drawParticles').then((m) => m.drawParticles));

const drawReactionDiffusionLazy = lazyGradient(() =>
  Promise.all([import('./drawReactionDiffusion'), import('./drawReactionDiffusionGL')]).then(([cpu, gl]) =>
    // Same dispatch pattern as every other Auto wrapper in this file (see
    // drawAngleAuto etc. below) — WebGL when supported, CPU fallback on
    // any failure — just constructed once both chunks have arrived instead
    // of at module-load time.
    (P: DrawCtx) => {
      if (gl.detectRDGLSupport()) {
        try {
          return gl.drawReactionDiffusionGL(P);
        } catch (err) {
          console.error('WebGL Reaction-Diffusion failed, falling back to CPU:', err);
        }
      }
      return cpu.drawReactionDiffusion(P);
    },
  ),
);

const drawFireworksLazy = lazyGradient(() =>
  Promise.all([import('./drawFireworks'), import('./drawFireworksGL')]).then(([cpu, gl]) =>
    (P: DrawCtx) => {
      if (gl.detectFireworksGLSupport()) {
        try {
          return gl.drawFireworksGL(P);
        } catch (err) {
          console.error('WebGL Fireworks failed, falling back to CPU:', err);
        }
      }
      return cpu.drawFireworks(P);
    },
  ),
);

const drawLightningLazy = lazyGradient(() =>
  Promise.all([import('./drawLightning'), import('./drawLightningGL')]).then(([cpu, gl]) =>
    (P: DrawCtx) => {
      if (gl.detectLightningGLSupport()) {
        try {
          return gl.drawLightningGL(P);
        } catch (err) {
          console.error('WebGL Lightning failed, falling back to CPU:', err);
        }
      }
      return cpu.drawLightning(P);
    },
  ),
);

function drawNoiseAuto(P: DrawCtx): CanvasGradient | undefined {
  if (detectNoiseGLSupport()) {
    try {
      return drawNoiseGL(P);
    } catch (err) {
      console.error('WebGL Noise failed, falling back to CPU:', err);
    }
  }
  return drawNoise(P);
}

function drawAngleAuto(P: DrawCtx): CanvasGradient | undefined {
  // Hard Edge has no GL implementation (the shader always blends) — skip
  // straight to the CPU path, which does implement it, rather than
  // silently rendering the smooth GL version with the toggle ignored.
  if (!P.angleHardEdge && detectAngleGLSupport()) {
    try {
      return drawAngleGL(P);
    } catch (err) {
      console.error('WebGL Angle failed, falling back to CPU:', err);
    }
  }
  return drawAngle(P);
}

function drawCausticsAuto(P: DrawCtx): CanvasGradient | undefined {
  if (detectCausticsGLSupport()) {
    try {
      return drawCausticsGL(P);
    } catch (err) {
      console.error('WebGL Caustics failed, falling back to CPU:', err);
    }
  }
  return drawCaustics(P);
}

function drawMarbleAuto(P: DrawCtx): CanvasGradient | undefined {
  if (detectMarbleGLSupport()) {
    try {
      return drawMarbleGL(P);
    } catch (err) {
      console.error('WebGL Marble failed, falling back to CPU:', err);
    }
  }
  return drawMarble(P);
}

function drawLavaLampAuto(P: DrawCtx): CanvasGradient | undefined {
  if (detectLavaLampGLSupport()) {
    try {
      return drawLavaLampGL(P);
    } catch (err) {
      console.error('WebGL Lava Lamp failed, falling back to CPU:', err);
    }
  }
  return drawLavaLamp(P);
}

function drawJuliaAuto(P: DrawCtx): CanvasGradient | undefined {
  if (detectJuliaGLSupport()) {
    try {
      return drawJuliaGL(P);
    } catch (err) {
      console.error('WebGL Julia failed, falling back to CPU:', err);
    }
  }
  return drawJulia(P);
}

function drawMetaballsAuto(P: DrawCtx): CanvasGradient | undefined {
  if (detectMetaballsGLSupport()) {
    try {
      return drawMetaballsGL(P);
    } catch (err) {
      console.error('WebGL Metaballs failed, falling back to CPU:', err);
    }
  }
  return drawMetaballs(P);
}


function drawTilingAuto(P: DrawCtx): CanvasGradient | undefined {
  if (detectTilingGLSupport()) {
    try {
      return drawTilingGL(P);
    } catch (err) {
      console.error('WebGL Tiling failed, falling back to CPU:', err);
    }
  }
  return drawTiling(P);
}

function drawTopographicAuto(P: DrawCtx): CanvasGradient | undefined {
  if (detectTopographicGLSupport()) {
    try {
      return drawTopographicGL(P);
    } catch (err) {
      console.error('WebGL Topographic failed, falling back to CPU:', err);
    }
  }
  return drawTopographic(P);
}

function drawVoronoiAuto(P: DrawCtx): CanvasGradient | undefined {
  if (detectVoronoiGLSupport()) {
    try {
      return drawVoronoiGL(P);
    } catch (err) {
      console.error('WebGL Voronoi failed, falling back to CPU:', err);
    }
  }
  return drawVoronoi(P);
}

// Only the 'helix' submode has a genuine per-pixel loop worth porting —
// the default 'blades' mode already draws via vector paths, same reasoning
// as Radial Burst's sweep-only port above.
function drawWindmillAuto(P: DrawCtx): CanvasGradient | undefined {
  if (P.windmillMode === 'helix' && detectWindmillGLSupport()) {
    try {
      return drawWindmillHelixGL(P);
    } catch (err) {
      console.error('WebGL Windmill (helix) failed, falling back to CPU:', err);
    }
  }
  return drawWindmill(P);
}

// The styled-field gradients (Smoke, Glass, Mesh, ...) are WebGL-only. With
// no WebGL2, or if a style's shader won't compile on this device, they fall
// back to a CPU stand-in (drawStyleFieldCPU.ts: same family of picture, simpler math) — still animated and palette-driven — rather
// than leaving the canvas blank.
function styleFieldAuto(id: StyleFieldId, P: DrawCtx): CanvasGradient | undefined {
  if (!hasStyleFieldFailed(id) && detectStyleFieldGLSupport()) {
    try {
      return drawStyleFieldGL(id, P);
    } catch (err) {
      console.error(`WebGL ${id} failed, falling back to the CPU version:`, err);
    }
  }
  return drawStyleFieldCPU(id, P);
}

// Alphabetical by id — keep new entries sorted in.
export const GRADIENT_DRAW_FNS: Record<string, (P: DrawCtx) => CanvasGradient | undefined> = {
  'angle': drawAngleAuto,
  'attractor': drawAttractorLazy,
  'bokeh': (P) => styleFieldAuto('bokeh', P),
  'caustics': drawCausticsAuto,
  'contour': (P) => styleFieldAuto('contour', P),
  'curtains': (P) => styleFieldAuto('curtains', P),
  'drape': (P) => styleFieldAuto('drape', P),
  'eclipse': (P) => styleFieldAuto('eclipse', P),
  'edge-glow': (P) => styleFieldAuto('edge-glow', P),
  'fireworks': drawFireworksLazy,
  'flow-mesh': (P) => styleFieldAuto('flow-mesh', P),
  'glass': (P) => styleFieldAuto('glass', P),
  'grid': drawGrid,
  'holographic': (P) => styleFieldAuto('holographic', P),
  'julia': drawJuliaAuto,
  'lava-lamp': drawLavaLampAuto,
  'lightning': drawLightningLazy,
  'marble': drawMarbleAuto,
  'mercury': (P) => styleFieldAuto('mercury', P),
  'ribbon': (P) => styleFieldAuto('ribbon', P),
  'iridescent': (P) => styleFieldAuto('iridescent', P),
  'embers': (P) => styleFieldAuto('embers', P),
  'bands': (P) => styleFieldAuto('bands', P),
  'mesh': (P) => styleFieldAuto('mesh', P),
  'metaballs': drawMetaballsAuto,
  'noise': drawNoiseAuto,
  'particles': drawParticlesLazy,
  'prism': (P) => styleFieldAuto('prism', P),
  'radial': drawRadial,
  'radial-burst': drawRadialBurst,
  'rays': (P) => styleFieldAuto('rays', P),
  'reaction-diffusion': drawReactionDiffusionLazy,
  'shapes': drawShapes,
  'smoke': (P) => styleFieldAuto('smoke', P),
  'spectral': (P) => styleFieldAuto('spectral', P),
  'tiling': drawTilingAuto,
  'topographic': drawTopographicAuto,
  'truchet': drawTruchet,
  'tunnel': (P) => styleFieldAuto('tunnel', P),
  'corridor': (P) => styleFieldAuto('corridor', P),
  'anemone': (P) => styleFieldAuto('anemone', P),
  'metalblobs': (P) => styleFieldAuto('metalblobs', P),
  'metalsea': (P) => styleFieldAuto('metalsea', P),
  'fractalbulb': (P) => styleFieldAuto('fractalbulb', P),
  'fractalhalls': (P) => styleFieldAuto('fractalhalls', P),
  'smokecolumn': (P) => styleFieldAuto('smokecolumn', P),
  'smokeburst': (P) => styleFieldAuto('smokeburst', P),
  'crystalcluster': (P) => styleFieldAuto('crystalcluster', P),
  'crystalcave': (P) => styleFieldAuto('crystalcave', P),
  'laserfans': (P) => styleFieldAuto('laserfans', P),
  'lasersheets': (P) => styleFieldAuto('lasersheets', P),
  'cloudsunrise': (P) => styleFieldAuto('cloudsunrise', P),
  'cloudstorm': (P) => styleFieldAuto('cloudstorm', P),
  'parasite': (P) => styleFieldAuto('parasite', P),
  'dandelion': (P) => styleFieldAuto('dandelion', P),
  'wake': (P) => styleFieldAuto('wake', P),
  'liquidlight': (P) => styleFieldAuto('liquidlight', P),
  'oilcells': (P) => styleFieldAuto('oilcells', P),
  'contentdrum': (P) => styleFieldAuto('contentdrum', P),
  'contentcorridor': (P) => styleFieldAuto('contentcorridor', P),
  'prismspokes': (P) => styleFieldAuto('prismspokes', P),
  'lightrails': (P) => styleFieldAuto('lightrails', P),
  'facetdrift': (P) => styleFieldAuto('facetdrift', P),
  'wirereveal': (P) => styleFieldAuto('wirereveal', P),
  'phyllo': (P) => styleFieldAuto('phyllo', P),
  'epicycle': (P) => styleFieldAuto('epicycle', P),
  'litcaps': (P) => styleFieldAuto('litcaps', P),
  'capsulestack': (P) => styleFieldAuto('capsulestack', P),
  'gzhelbrush': (P) => styleFieldAuto('gzhelbrush', P),
  'softbarrel': (P) => styleFieldAuto('softbarrel', P),
  'isogrid': (P) => styleFieldAuto('isogrid', P),
  'linemaze': (P) => styleFieldAuto('linemaze', P),
  'beadspokes': (P) => styleFieldAuto('beadspokes', P),
  'brushbloom': (P) => styleFieldAuto('brushbloom', P),
  'fanfold': (P) => styleFieldAuto('fanfold', P),
  'shearquad': (P) => styleFieldAuto('shearquad', P),
  'overlapdots': (P) => styleFieldAuto('overlapdots', P),
  'echostack': (P) => styleFieldAuto('echostack', P),
  'orbfield': (P) => styleFieldAuto('orbfield', P),
  'breathingorb': (P) => styleFieldAuto('breathingorb', P),
  'sawswirl': (P) => styleFieldAuto('sawswirl', P),
  'overlaprosette': (P) => styleFieldAuto('overlaprosette', P),
  'halfmoons': (P) => styleFieldAuto('halfmoons', P),
  'splitrings': (P) => styleFieldAuto('splitrings', P),
  'crossstitch': (P) => styleFieldAuto('crossstitch', P),
  'tullecurtain': (P) => styleFieldAuto('tullecurtain', P),
  'petaltiles': (P) => styleFieldAuto('petaltiles', P),
  'warpgrid': (P) => styleFieldAuto('warpgrid', P),
  'constellation': (P) => styleFieldAuto('constellation', P),
  'starfield': (P) => styleFieldAuto('starfield', P),
  'colorblocks': (P) => styleFieldAuto('colorblocks', P),
  'washes': (P) => styleFieldAuto('washes', P),
  'armillary': (P) => styleFieldAuto('armillary', P),
  'fibsphere': (P) => styleFieldAuto('fibsphere', P),
  'dotdissolve': (P) => styleFieldAuto('dotdissolve', P),
  'ptvase': (P) => styleFieldAuto('ptvase', P),
  'glyphtiles': (P) => styleFieldAuto('glyphtiles', P),
  'glyphfield': (P) => styleFieldAuto('glyphfield', P),
  'arccells': (P) => styleFieldAuto('arccells', P),
  'orbitgrid': (P) => styleFieldAuto('orbitgrid', P),
  'pttorus': (P) => styleFieldAuto('pttorus', P),
  'ptsphere': (P) => styleFieldAuto('ptsphere', P),
  'bokehclear': (P) => styleFieldAuto('bokehclear', P),
  'bokehring': (P) => styleFieldAuto('bokehring', P),
  'bokehhex': (P) => styleFieldAuto('bokehhex', P),
  'hextunnel': (P) => styleFieldAuto('hextunnel', P),
  'gyro': (P) => styleFieldAuto('gyro', P),
  'glassbricks': (P) => styleFieldAuto('glassbricks', P),
  'frost': (P) => styleFieldAuto('frost', P),
  'terrace': (P) => styleFieldAuto('terrace', P),
  'blinds': (P) => styleFieldAuto('blinds', P),
  'skyline': (P) => styleFieldAuto('skyline', P),
  'beadcorridor': (P) => styleFieldAuto('beadcorridor', P),
  'crumple': (P) => styleFieldAuto('crumple', P),
  'bubblering': (P) => styleFieldAuto('bubblering', P),
  'glassblob': (P) => styleFieldAuto('glassblob', P),
  'cloth': (P) => styleFieldAuto('cloth', P),
  'satin': (P) => styleFieldAuto('satin', P),
  'inkblots': (P) => styleFieldAuto('inkblots', P),
  'inkplume': (P) => styleFieldAuto('inkplume', P),
  'particlering': (P) => styleFieldAuto('particlering', P),
  'beams': (P) => styleFieldAuto('beams', P),
  'slice': (P) => styleFieldAuto('slice', P),
  'dotmandala': (P) => styleFieldAuto('dotmandala', P),
  'rosecurves': (P) => styleFieldAuto('rosecurves', P),
  'specring': (P) => styleFieldAuto('specring', P),
  'specscope': (P) => styleFieldAuto('specscope', P),
  'specbars': (P) => styleFieldAuto('specbars', P),
  'gradstripes': (P) => styleFieldAuto('gradstripes', P),
  'chains': (P) => styleFieldAuto('chains', P),
  'discoballs': (P) => styleFieldAuto('discoballs', P),
  'bubbles': (P) => styleFieldAuto('bubbles', P),
  'lenses': (P) => styleFieldAuto('lenses', P),
  'shards': (P) => styleFieldAuto('shards', P),
  'ripples': (P) => styleFieldAuto('ripples', P),
  'strata': (P) => styleFieldAuto('strata', P),
  'metasplit': (P) => styleFieldAuto('metasplit', P),
  'pastelmaze': (P) => styleFieldAuto('pastelmaze', P),
  'paperwires': (P) => styleFieldAuto('paperwires', P),
  'scales': (P) => styleFieldAuto('scales', P),
  'lozenges': (P) => styleFieldAuto('lozenges', P),
  'softcells': (P) => styleFieldAuto('softcells', P),
  'squircles': (P) => styleFieldAuto('squircles', P),
  'pearlblob': (P) => styleFieldAuto('pearlblob', P),
  'globecontour': (P) => styleFieldAuto('globecontour', P),
  'globecraters': (P) => styleFieldAuto('globecraters', P),
  'flowlines': (P) => styleFieldAuto('flowlines', P),
  'urchin': (P) => styleFieldAuto('urchin', P),
  'orbits': (P) => styleFieldAuto('orbits', P),
  'dotrings': (P) => styleFieldAuto('dotrings', P),
  'curtainrain': (P) => styleFieldAuto('curtainrain', P),
  'prismfold': (P) => styleFieldAuto('prismfold', P),
  'glassdrops': (P) => styleFieldAuto('glassdrops', P),
  'meshweave': (P) => styleFieldAuto('meshweave', P),
  'globemirror': (P) => styleFieldAuto('globemirror', P),
  'sprouts': (P) => styleFieldAuto('sprouts', P),
  'colony': (P) => styleFieldAuto('colony', P),
  'isoblocks': (P) => styleFieldAuto('isoblocks', P),
  'wires': (P) => styleFieldAuto('wires', P),
  'planet': (P) => styleFieldAuto('planet', P),
  'discs': (P) => styleFieldAuto('discs', P),
  'growthink': (P) => styleFieldAuto('growthink', P),
  'growth': (P) => styleFieldAuto('growth', P),
  'automata': (P) => styleFieldAuto('automata', P),
  'orb': (P) => styleFieldAuto('orb', P),
  'globecheck': (P) => styleFieldAuto('globecheck', P),
  'globewire': (P) => styleFieldAuto('globewire', P),
  'globedots': (P) => styleFieldAuto('globedots', P),
  'linefield': (P) => styleFieldAuto('linefield', P),
  'shells': (P) => styleFieldAuto('shells', P),
  'horizon': (P) => styleFieldAuto('horizon', P),
  'wormhole': (P) => styleFieldAuto('wormhole', P),
  'globe': (P) => styleFieldAuto('globe', P),
  'voronoi': drawVoronoiAuto,
  'vortex': (P) => styleFieldAuto('vortex', P),
  'waves': (P) => styleFieldAuto('waves', P),
  'windmill': drawWindmillAuto,
};
