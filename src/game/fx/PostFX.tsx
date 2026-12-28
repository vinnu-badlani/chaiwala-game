import { useEffect, useMemo } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { FullScreenQuad, Pass } from 'three/addons/postprocessing/Pass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import type { Theme } from './themes';

const VERT = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';

/**
 * Screen-space ambient occlusion from the depth buffer alone: ten taps on a spiral, counting
 * neighbours that stick out above the surface. Glass does not write depth, so it never leaves halos.
 */
class AOPass extends Pass {
  private mat = new THREE.ShaderMaterial({
    uniforms: {
      tDiffuse: { value: null }, tDepth: { value: null }, proj: { value: new THREE.Matrix4() }, inv: { value: new THREE.Matrix4() },
    },
    vertexShader: VERT,
    fragmentShader: /* glsl */ `
      uniform sampler2D tDiffuse, tDepth; uniform mat4 proj, inv; varying vec2 vUv;
      vec3 viewAt(vec2 uv){ vec4 p = inv * vec4(vec3(uv, texture2D(tDepth, uv).x) * 2.0 - 1.0, 1.0); return p.xyz / p.w; }
      void main(){
        vec4 color = texture2D(tDiffuse, vUv);
        if (texture2D(tDepth, vUv).x >= 0.9999) { gl_FragColor = color; return; }
        vec3 p = viewAt(vUv);
        vec3 n = normalize(cross(dFdx(p), dFdy(p)));
        float spin = fract(52.98 * fract(dot(gl_FragCoord.xy, vec2(0.0671, 0.0058)))) * 6.283;
        float radius = 0.28, occ = 0.0;
        vec2 reach = radius * vec2(proj[0][0], proj[1][1]) * 0.5 / -p.z;
        for (int i = 0; i < 10; i++) {
          float k = (float(i) + 0.5) / 10.0, a = float(i) * 2.399 + spin;
          vec3 d = viewAt(vUv + vec2(cos(a), sin(a)) * reach * k) - p;
          float len = length(d);
          occ += max(0.0, dot(n, d / max(len, 1e-4)) - 0.12) * smoothstep(radius * 2.0, radius * 0.5, len);
        }
        gl_FragColor = vec4(color.rgb * (1.0 - clamp(occ * 0.17, 0.0, 0.55)), color.a);
      }`,
    depthTest: false, depthWrite: false,
  });
  private quad = new FullScreenQuad(this.mat);
  constructor(private camera: THREE.Camera) { super(); }
  render(renderer: THREE.WebGLRenderer, write: THREE.WebGLRenderTarget, read: THREE.WebGLRenderTarget) {
    const u = this.mat.uniforms;
    u.tDiffuse.value = read.texture;
    u.tDepth.value = read.depthTexture;
    u.proj.value.copy(this.camera.projectionMatrix);
    u.inv.value.copy(this.camera.projectionMatrixInverse);
    renderer.setRenderTarget(this.renderToScreen ? null : write);
    this.quad.render(renderer);
  }
  dispose() { this.mat.dispose(); this.quad.dispose(); }
}

/** Warm film grade: a little contrast and saturation, warm highlights, soft vignette. */
const Grade = {
  uniforms: { tDiffuse: { value: null } },
  vertexShader: VERT,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse; varying vec2 vUv;
    void main(){
      vec4 c = texture2D(tDiffuse, vUv);
      float l = dot(c.rgb, vec3(0.299, 0.587, 0.114));
      vec3 col = mix(vec3(l), c.rgb, 1.08);
      col = mix(col, col * col * (3.0 - 2.0 * col), 0.16);
      col *= mix(vec3(0.98, 0.99, 1.03), vec3(1.03, 1.0, 0.96), l);
      col *= 1.0 - smoothstep(0.55, 0.95, distance(vUv, vec2(0.5))) * 0.28;
      gl_FragColor = vec4(col, c.a);
    }`,
};

/** Takes over rendering while mounted. Unmounting it hands the plain renderer back. */
export function PostFX({ ao, theme }: { ao: boolean; theme: Theme }) {
  const { gl, scene, camera, size, viewport } = useThree();
  const rig = useMemo(() => {
    const target = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4, depthTexture: new THREE.DepthTexture(1, 1) });
    const composer = new EffectComposer(gl, target);
    const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.3, 0.5, 0.9);
    const passes: Pass[] = [new RenderPass(scene, camera), ...(ao ? [new AOPass(camera)] : []), bloom, new OutputPass(), new ShaderPass(Grade)];
    passes.forEach((p) => composer.addPass(p));
    return { composer, bloom, passes };
  }, [gl, scene, camera, ao]);
  useEffect(() => () => { rig.passes.forEach((p) => p.dispose()); rig.composer.dispose(); }, [rig]);
  useEffect(() => {
    rig.composer.setPixelRatio(viewport.dpr);
    rig.composer.setSize(size.width, size.height);
  }, [rig, size, viewport.dpr]);
  useEffect(() => { [rig.bloom.strength, rig.bloom.threshold] = theme.bloom; }, [rig, theme]);
  useFrame(() => rig.composer.render(), 1);
  return null;
}
