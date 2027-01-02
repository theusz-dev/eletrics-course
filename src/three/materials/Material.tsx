/* eslint-disable react-hooks/refs, react-hooks/preserve-manual-memoization -- React Three Fiber mutates three.js objects; these React Compiler rules do not apply here (the compiler is not used). */
/**
 * `<Material preset="copper" />`: a MeshPhysicalMaterial from the library,
 * with overrides, cutaway support and a cheaper fallback for transparent
 * materials on the lowest quality level.
 */
import { createContext, useContext, useLayoutEffect, useMemo, useRef } from 'react';
import {
  AdditiveBlending,
  Color,
  DoubleSide,
  FrontSide,
  Vector2,
  type ColorRepresentation,
  type Side,
} from 'three';
import { useView } from '../core/view';
import { QUALITY, useQuality } from '../core/quality';
import { PRESETS, type MaterialPreset, type PresetName } from './presets';

/**
 * Glass drawn as a simple blend instead of refraction. For scenes with many
 * small parts: refraction costs an extra pass and hides the outline of bulbs
 * seen from far.
 */
export const SimpleGlass = createContext(false);

export interface MaterialProps extends MaterialPreset {
  preset?: PresetName;
  /** Cut by the cutaway plane (outer shells). The cut face shows as solid `cutColor`. */
  clip?: boolean;
  /** Colour of the cut face; defaults to a darker body colour. */
  cutColor?: ColorRepresentation;
  /** Depth of the moulding grain (mm); by default it follows the finish. */
  grain?: number;
  /** A wall too thin to show a cut face (bulbs): only its front faces are drawn, cut or not. */
  thin?: boolean;
  side?: Side;
  attach?: string;
}

interface CompiledShader {
  uniforms: Record<string, { value: unknown }>;
  vertexShader: string;
  fragmentShader: string;
}

/**
 * Surface detail in the shader, in the part's own millimetres (no UVs needed):
 * x = roughness variation (handling marks, uneven finish), y = height of the
 * moulding grain in mm. Each octave fades out before it gets smaller than a
 * pixel, so nothing shimmers. Scenes in metres see only a flat average.
 */
const DETAIL_HEAD = /* glsl */ `
uniform vec2 uKitDetail;
varying vec3 vKitPos;
float kitHash(vec3 p) {
  p = fract(p * 0.3183099 + vec3(0.11, 0.17, 0.13));
  p *= 17.0;
  return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
}
float kitNoise(vec3 x) {
  vec3 i = floor(x);
  vec3 f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(mix(kitHash(i), kitHash(i + vec3(1, 0, 0)), f.x),
        mix(kitHash(i + vec3(0, 1, 0)), kitHash(i + vec3(1, 1, 0)), f.x), f.y),
    mix(mix(kitHash(i + vec3(0, 0, 1)), kitHash(i + vec3(1, 0, 1)), f.x),
        mix(kitHash(i + vec3(0, 1, 1)), kitHash(i + vec3(1, 1, 1)), f.x), f.y), f.z);
}
float kitFade(float cells) { return 1.0 - smoothstep(0.35, 0.9, cells); }
`;

const DETAIL_ROUGHNESS = /* glsl */ `
  float kitPixel = max(length(dFdx(vKitPos)), length(dFdy(vKitPos)));
  float kitSmudge = kitNoise(vKitPos * 0.13) * 0.6 + kitNoise(vKitPos * 0.55 + 7.0) * 0.4 * kitFade(kitPixel * 0.55);
  roughnessFactor = clamp(roughnessFactor * (1.0 + uKitDetail.x * (kitSmudge - 0.45) * 2.0), 0.02, 1.0);
`;

const DETAIL_NORMAL = /* glsl */ `
  float kitFine = kitFade(kitPixel * 5.0);
  if (kitFine > 0.0 && uKitDetail.y > 0.0) {
    float kitHeight = kitNoise(vKitPos * 5.0) * uKitDetail.y * kitFine;
    vec3 kitDx = dFdx(-vViewPosition);
    vec3 kitDy = dFdy(-vViewPosition);
    vec3 kitR1 = cross(kitDy, normal);
    vec3 kitR2 = cross(normal, kitDx);
    float kitDet = dot(kitDx, kitR1);
    vec3 kitGrad = sign(kitDet) * (dFdx(kitHeight) * kitR1 + dFdy(kitHeight) * kitR2);
    normal = normalize(abs(kitDet) * normal - kitGrad);
  }
`;

/**
 * Glass without refraction: clear where it is seen face on, denser at the
 * rim and where it reflects, so the outline of a bulb still reads.
 */
const GLASS_ALPHA = /* glsl */ `
  float kitRim = pow(1.0 - abs(dot(normalize(normal), normalize(vViewPosition))), 2.0);
  float kitShine = dot(totalSpecular, vec3(0.3333));
  gl_FragColor.a = clamp(mix(gl_FragColor.a * 0.4, 0.45, kitRim) + kitShine * 0.3, 0.0, 0.9);
`;

/** Finish of a surface: how uneven its shine is and how deep its grain. */
function detailOf(p: MaterialPreset, grain?: number): [number, number] {
  if (p.transmission || p.emissiveIntensity) return [0, 0];
  const rough = typeof p.roughness === 'number' ? p.roughness : 0.5;
  // A grain of 0 asks for a clean sheet: even shine, no handling marks.
  if (grain !== undefined) return [grain === 0 ? 0.06 : 0.3, grain];
  if (p.metalness === 1) return [rough < 0.1 ? 0.15 : 0.45, 0.004];
  if (p.clearcoat) return [0.35, 0.004];
  return [0.3, rough > 0.4 ? 0.022 : 0.008];
}

/**
 * Back faces seen through the cut are painted flat, so shells read as solid.
 * Only while this material is being cut: other double-sided surfaces (thin
 * sheets, labels) keep their normal shading on the back.
 */
function patchShader(
  color: { value: Color },
  on: { value: number },
  detail: { value: Vector2 } | null,
  glass: boolean,
) {
  return (shader: CompiledShader) => {
    shader.uniforms.uCutColor = color;
    shader.uniforms.uCutOn = on;
    shader.fragmentShader =
      `uniform vec3 uCutColor;\nuniform float uCutOn;\n${shader.fragmentShader}`.replace(
        '#include <dithering_fragment>',
        '#include <dithering_fragment>\n  if (!gl_FrontFacing && uCutOn > 0.5) gl_FragColor = vec4(uCutColor, 1.0);',
      );
    if (glass)
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `#include <opaque_fragment>${GLASS_ALPHA}`,
      );
    if (!detail) return;
    shader.uniforms.uKitDetail = detail;
    shader.vertexShader = `varying vec3 vKitPos;\n${shader.vertexShader}`.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
  vKitPos = position * vec3(length(modelMatrix[0].xyz), length(modelMatrix[1].xyz), length(modelMatrix[2].xyz));`,
    );
    shader.fragmentShader = `${DETAIL_HEAD}${shader.fragmentShader}`
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>${DETAIL_ROUGHNESS}`,
      )
      .replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>${DETAIL_NORMAL}`,
      );
  };
}

const programKey = (fine: boolean, glass: boolean) => () =>
  `kit3d-v3${fine ? '-detail' : ''}${glass ? '-glass' : ''}`;

export function Material({
  preset,
  clip = false,
  thin = false,
  grain = preset === 'epoxyBlack' ? 0.004 : undefined,
  cutColor,
  side,
  attach,
  ...overrides
}: MaterialProps) {
  const { cutaway, cutPlanes } = useView();
  const lowQuality = useQuality((s) => s.level === 'baixa');
  const params: MaterialPreset = { ...(preset ? PRESETS[preset] : {}), ...overrides };

  const uniform = useRef({ value: new Color() }).current;
  const cutOn = useRef({ value: 0 }).current;
  const fine = useQuality((s) => QUALITY[s.level].surfaceDetail);
  const detail = useRef({ value: new Vector2() }).current;
  detail.value.set(...detailOf(params, grain));
  // Transmission costs an extra scene pass; on the lowest level glass is a simple blend.
  const simpleGlass = useContext(SimpleGlass);
  const blended = (lowQuality || simpleGlass) && !!params.transmission;
  const onBeforeCompile = useMemo(
    () => patchShader(uniform, cutOn, fine ? detail : null, blended),
    [uniform, cutOn, detail, fine, blended],
  );
  const cacheKey = useMemo(() => programKey(fine, blended), [fine, blended]);
  const baseColor = (params.color ?? '#ffffff') as ColorRepresentation;
  useLayoutEffect(() => {
    if (cutColor !== undefined) uniform.value.set(cutColor);
    else uniform.value.set(baseColor).multiplyScalar(0.55);
  }, [uniform, cutColor, baseColor]);

  if (blended) {
    const amount = params.transmission ?? 0;
    params.transmission = 0;
    params.transparent = true;
    params.opacity = 1 - amount * 0.8;
    params.depthWrite = false;
    if (thin) {
      // Clear glass has no colour of its own: only its reflections are added,
      // so a filament behind it keeps its full brightness (and its bloom).
      params.color = new Color(baseColor).multiplyScalar(0.2);
      params.blending = AdditiveBlending;
    }
  }

  const cut = clip && cutaway;
  cutOn.value = cut ? 1 : 0;

  return (
    <meshPhysicalMaterial
      key={`${fine}${blended}`}
      {...(attach ? { attach } : {})}
      {...params}
      side={cut && !thin ? DoubleSide : (side ?? FrontSide)}
      clippingPlanes={cut ? cutPlanes : null}
      onBeforeCompile={onBeforeCompile}
      customProgramCacheKey={cacheKey}
    />
  );
}
