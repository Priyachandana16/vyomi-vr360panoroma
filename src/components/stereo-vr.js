/**
 * Google Cardboard / YouTube VR Stereo Split-Screen controller.
 * Renders Left and Right eyes into offscreen WebGLRenderTargets and composites
 * them with real-time barrel pre-distortion + soft rounded lens vignette
 * so physical VR Box convex lenses produce wide, straight, peripheral immersion.
 */

export const VR_DISTORTION_PRESETS = {
  cardboard: { label: 'Cardboard', k1: 0.26, k2: 0.12 },
  jiodive: { label: 'JioDive', k1: 0.32, k2: 0.16 },
  flat: { label: 'Flat', k1: 0.0, k2: 0.0 },
};

const CARDBOARD_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

const MATTE_BLACK = 0x0b0b0c;

const CARDBOARD_FRAGMENT_SHADER = /* glsl */ `
  precision highp float;
  const vec3 MATTE = vec3(0.0431, 0.0431, 0.0471); // #0B0B0C
  uniform sampler2D tEye;
  uniform vec2 uLensParams;
  uniform float uAspect;
  varying vec2 vUv;

  void main() {
    vec2 p = vUv * 2.0 - 1.0;
    vec2 pAspect = vec2(p.x * uAspect, p.y);
    float r2 = dot(pAspect, pAspect);

    float k1 = uLensParams.x;
    float k2 = uLensParams.y;
    float activeBlend = step(0.001, k1 + k2);

    // Barrel pre-distortion + gentle pre-scale so convex VR lenses straighten lines
    // and reveal wide peripheral architecture without cropped corners
    float warp = 1.0 + k1 * r2 + k2 * r2 * r2;
    float preScale = mix(1.0, 0.86, activeBlend);
    vec2 warped = p * warp * preScale;
    vec2 srcUv = warped * 0.5 + 0.5;

    if (srcUv.x <= 0.001 || srcUv.x >= 0.999 || srcUv.y <= 0.001 || srcUv.y >= 0.999) {
      gl_FragColor = vec4(MATTE, 1.0);
      return;
    }

    vec4 texel = texture2D(tEye, clamp(srcUv, 0.002, 0.998));

    // Soft rounded YouTube VR / Cardboard lens edge mask
    float vig = 1.0;
    if (activeBlend > 0.5) {
      vec2 edgeDist = abs(warped);
      float boxR = pow(pow(edgeDist.x, 4.0) + pow(edgeDist.y, 4.0), 0.25);
      vig = 1.0 - smoothstep(0.90, 1.0, boxR);
    }

    gl_FragColor = vec4(mix(MATTE, texel.rgb, vig), 1.0);
  }
`;

export class StereoVRController {
  constructor(sceneEl, { onEnter, onExit, baseFov = 98, opticalFov = 106 } = {}) {
    this.sceneEl = sceneEl;
    this.onEnter = onEnter;
    this.onExit = onExit;
    this.active = false;

    this.baseFov = baseFov;
    this.opticalFov = opticalFov;
    this.eyeSep = 0.064;
    this.preset = 'cardboard';
    this.k1 = VR_DISTORTION_PRESETS.cardboard.k1;
    this.k2 = VR_DISTORTION_PRESETS.cardboard.k2;

    this.stereoCamera = new THREE.StereoCamera();
    this.stereoCamera.aspect = 0.5;
    this.stereoCamera.eyeSep = this.eyeSep;

    this.proxyCamera = new THREE.PerspectiveCamera();
    this.proxyCamera.matrixAutoUpdate = false;

    this.originalRender = null;
    this.size = new THREE.Vector2();
    this.bufferSize = new THREE.Vector2();
    this.prevClearColor = new THREE.Color();
    this.prevClearAlpha = 1;
    this.safeAreaProbe = null;
    this.renderTargetL = null;
    this.renderTargetR = null;
    this.rtWidth = 0;
    this.rtHeight = 0;

    this.quadScene = null;
    this.quadCamera = null;
    this.quadGeometry = null;
    this.quadMaterial = null;
    this.quadUniforms = null;

    this.onFullscreenChange = this.onFullscreenChange.bind(this);
    this.onKeyDown = this.onKeyDown.bind(this);
    this.onResize = this.onResize.bind(this);
    this.safeAreaInsetCss = 0;
  }

  onResize() {
    // Re-measure notch insets after rotation; render loop picks it up next frame
    requestAnimationFrame(() => {
      this.safeAreaInsetCss = this.readSafeAreaInsetCss();
    });
  }

  setPreset(presetKey) {
    const preset = VR_DISTORTION_PRESETS[presetKey];
    if (!preset) return;
    this.preset = presetKey;
    this.k1 = preset.k1;
    this.k2 = preset.k2;
    if (this.quadUniforms) {
      this.quadUniforms.uLensParams.value.set(this.k1, this.k2);
    }
  }

  setEyeSep(ipdMeters) {
    this.eyeSep = THREE.MathUtils.clamp(ipdMeters, 0.052, 0.074);
    this.stereoCamera.eyeSep = this.eyeSep;
  }

  setOpticalFov(fovDeg) {
    this.opticalFov = THREE.MathUtils.clamp(fovDeg, 94, 114);
  }

  resetCalibration() {
    this.setPreset('cardboard');
    this.setEyeSep(0.064);
    this.setOpticalFov(106);
  }

  /**
   * Reads the landscape notch / rounded-corner safe-area insets (CSS px) via a hidden probe
   * so both eye boxes can be inset symmetrically and stay perfectly centered.
   */
  readSafeAreaInsetCss() {
    if (!this.safeAreaProbe) {
      const probe = document.createElement('div');
      probe.setAttribute('aria-hidden', 'true');
      probe.style.cssText =
        'position:fixed;left:0;top:0;width:0;height:0;visibility:hidden;pointer-events:none;' +
        'padding-left:env(safe-area-inset-left,0px);padding-right:env(safe-area-inset-right,0px);';
      document.body.appendChild(probe);
      this.safeAreaProbe = probe;
    }
    const cs = getComputedStyle(this.safeAreaProbe);
    const left = parseFloat(cs.paddingLeft) || 0;
    const right = parseFloat(cs.paddingRight) || 0;
    return Math.max(left, right);
  }

  ensureCompositorResources(eyeBufW, bufH) {
    const targetW = Math.max(1, eyeBufW);
    const targetH = Math.max(1, bufH);

    if (!this.renderTargetL || !this.renderTargetR) {
      const rtOpts = {
        minFilter: THREE.LinearFilter,
        magFilter: THREE.LinearFilter,
        format: THREE.RGBAFormat,
        type: THREE.UnsignedByteType,
        depthBuffer: true,
        stencilBuffer: false,
      };
      this.renderTargetL = new THREE.WebGLRenderTarget(targetW, targetH, rtOpts);
      this.renderTargetR = new THREE.WebGLRenderTarget(targetW, targetH, rtOpts);
      this.renderTargetL.texture.colorSpace = THREE.SRGBColorSpace;
      this.renderTargetR.texture.colorSpace = THREE.SRGBColorSpace;
      this.renderTargetL.texture.generateMipmaps = false;
      this.renderTargetR.texture.generateMipmaps = false;
      this.rtWidth = targetW;
      this.rtHeight = targetH;
    } else if (this.rtWidth !== targetW || this.rtHeight !== targetH) {
      this.renderTargetL.setSize(targetW, targetH);
      this.renderTargetR.setSize(targetW, targetH);
      this.rtWidth = targetW;
      this.rtHeight = targetH;
    }

    if (!this.quadScene) {
      this.quadUniforms = {
        tEye: { value: null },
        uLensParams: { value: new THREE.Vector2(this.k1, this.k2) },
        uAspect: { value: targetW / targetH },
      };
      this.quadMaterial = new THREE.ShaderMaterial({
        uniforms: this.quadUniforms,
        vertexShader: CARDBOARD_VERTEX_SHADER,
        fragmentShader: CARDBOARD_FRAGMENT_SHADER,
        depthTest: false,
        depthWrite: false,
      });
      this.quadGeometry = new THREE.PlaneGeometry(2, 2);
      const quadMesh = new THREE.Mesh(this.quadGeometry, this.quadMaterial);
      quadMesh.frustumCulled = false;

      this.quadScene = new THREE.Scene();
      this.quadScene.add(quadMesh);
      this.quadCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    }
  }

  disposeCompositorResources() {
    if (this.renderTargetL) {
      this.renderTargetL.dispose();
      this.renderTargetL = null;
    }
    if (this.renderTargetR) {
      this.renderTargetR.dispose();
      this.renderTargetR = null;
    }
    if (this.quadGeometry) {
      this.quadGeometry.dispose();
      this.quadGeometry = null;
    }
    if (this.quadMaterial) {
      this.quadMaterial.dispose();
      this.quadMaterial = null;
    }
    this.quadScene = null;
    this.quadCamera = null;
    this.quadUniforms = null;
    this.rtWidth = 0;
    this.rtHeight = 0;
  }

  enter() {
    if (this.active || !this.sceneEl || !this.sceneEl.renderer) return;

    const scene = this.sceneEl;
    const renderer = scene.renderer;
    this.active = true;
    this.originalRender = scene.render;

    const stereoCamera = this.stereoCamera;
    const proxyCamera = this.proxyCamera;

    this.safeAreaInsetCss = this.readSafeAreaInsetCss();

    const stereoRender = () => {
      if (!this.active) return;

      scene.timer.update();
      scene.delta = 1000 * scene.timer.getDelta();
      scene.time = 1000 * scene.timer.getElapsed();
      if (scene.isPlaying) {
        scene.tick(scene.time, scene.delta);
      }

      if (scene.object3D && scene.camera) {
        scene.object3D.updateMatrixWorld();
        if (scene.camera.parent === null) {
          scene.camera.updateMatrixWorld();
        }

        // Work in exact drawing-buffer pixels so eye boxes never leave a fractional sliver
        const pr = renderer.getPixelRatio ? renderer.getPixelRatio() : 1;
        renderer.getDrawingBufferSize(this.bufferSize);
        const bufW = Math.max(2, Math.floor(this.bufferSize.x));
        const bufH = Math.max(1, Math.floor(this.bufferSize.y));

        // Symmetric notch / safe-area inset on both outer edges keeps the two eyes centered
        const insetBuf = Math.min(
          Math.floor(bufW * 0.12),
          Math.round(this.safeAreaInsetCss * pr)
        );
        const eyeBufW = Math.max(1, Math.floor((bufW - insetBuf * 2) / 2));
        const leftX = insetBuf;
        const rightX = bufW - insetBuf - eyeBufW;

        this.ensureCompositorResources(eyeBufW, bufH);

        // Apply Cardboard wide optical FOV while preserving walkable glide zoom deltas
        const currentSceneFov = scene.camera.fov || this.baseFov;
        const glideDelta = currentSceneFov - this.baseFov;
        proxyCamera.fov = THREE.MathUtils.clamp(this.opticalFov + glideDelta, 58, 120);
        proxyCamera.aspect = (eyeBufW * 2) / bufH;
        proxyCamera.near = scene.camera.near;
        proxyCamera.far = scene.camera.far;
        proxyCamera.zoom = scene.camera.zoom || 1;
        proxyCamera.matrixWorld.copy(scene.camera.matrixWorld);
        proxyCamera.matrixWorldInverse.copy(scene.camera.matrixWorldInverse);
        proxyCamera.updateProjectionMatrix();

        stereoCamera.eyeSep = this.eyeSep;
        stereoCamera.update(proxyCamera);

        const prevAutoClear = renderer.autoClear;
        renderer.autoClear = false;
        renderer.getClearColor(this.prevClearColor);
        this.prevClearAlpha = renderer.getClearAlpha();

        // 1. Render Left & Right eyes cleanly into offscreen WebGLRenderTargets
        renderer.setScissorTest(false);

        renderer.setRenderTarget(this.renderTargetL);
        renderer.clear();
        renderer.render(scene.object3D, stereoCamera.cameraL);

        renderer.setRenderTarget(this.renderTargetR);
        renderer.clear();
        renderer.render(scene.object3D, stereoCamera.cameraR);

        // 2. Clear the ENTIRE canvas to matte black #0B0B0C (no leftover corner slivers)
        renderer.setRenderTarget(null);
        renderer.setClearColor(MATTE_BLACK, 1);
        renderer.setScissorTest(false);
        renderer.setViewport(0, 0, bufW / pr, bufH / pr);
        renderer.clear(true, true, true);

        // 3. Composite both eyes with Cardboard barrel pre-distortion + rounded lens mask.
        //    three.js multiplies viewport/scissor by the pixel ratio and rounds, so passing
        //    bufferPx / pr lands on exact integer drawing-buffer pixels.
        this.quadUniforms.uLensParams.value.set(this.k1, this.k2);
        this.quadUniforms.uAspect.value = eyeBufW / bufH;
        renderer.setScissorTest(true);

        renderer.setScissor(leftX / pr, 0, eyeBufW / pr, bufH / pr);
        renderer.setViewport(leftX / pr, 0, eyeBufW / pr, bufH / pr);
        this.quadUniforms.tEye.value = this.renderTargetL.texture;
        renderer.render(this.quadScene, this.quadCamera);

        renderer.setScissor(rightX / pr, 0, eyeBufW / pr, bufH / pr);
        renderer.setViewport(rightX / pr, 0, eyeBufW / pr, bufH / pr);
        this.quadUniforms.tEye.value = this.renderTargetR.texture;
        renderer.render(this.quadScene, this.quadCamera);

        renderer.setScissorTest(false);
        renderer.setViewport(0, 0, bufW / pr, bufH / pr);
        renderer.setClearColor(this.prevClearColor, this.prevClearAlpha);
        renderer.autoClear = prevAutoClear;
      }

      if (scene.isPlaying) {
        scene.tock(scene.time, scene.delta, scene.camera);
      }
    };

    scene.render = stereoRender;
    renderer.setAnimationLoop(stereoRender);

    // Attempt fullscreen + landscape orientation lock cleanly where supported
    const rootEl = document.documentElement;
    if (!document.fullscreenElement && rootEl.requestFullscreen) {
      rootEl.requestFullscreen({ navigationUI: 'hide' }).catch(() => {});
    }
    if (screen.orientation && screen.orientation.lock) {
      screen.orientation.lock('landscape').catch(() => {});
    }

    document.addEventListener('fullscreenchange', this.onFullscreenChange);
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('resize', this.onResize);
    window.addEventListener('orientationchange', this.onResize);

    if (this.onEnter) this.onEnter();
  }

  exit() {
    if (!this.active) return;
    this.active = false;

    const scene = this.sceneEl;
    const renderer = scene.renderer;

    if (this.originalRender) {
      scene.render = this.originalRender;
      renderer.setAnimationLoop(this.originalRender);
      this.originalRender = null;
    }

    renderer.setRenderTarget(null);
    renderer.getSize(this.size);
    renderer.setScissorTest(false);
    renderer.setViewport(0, 0, this.size.width, this.size.height);
    this.disposeCompositorResources();

    if (document.fullscreenElement && document.exitFullscreen) {
      document.exitFullscreen().catch(() => {});
    }
    if (screen.orientation && screen.orientation.unlock) {
      try {
        screen.orientation.unlock();
      } catch {
        // Ignore on unsupported browsers
      }
    }

    document.removeEventListener('fullscreenchange', this.onFullscreenChange);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('resize', this.onResize);
    window.removeEventListener('orientationchange', this.onResize);

    scene.resize();
    if (this.onExit) this.onExit();
  }

  onFullscreenChange() {
    if (!document.fullscreenElement && this.active && !AFRAME.utils.device.isMobile()) {
      this.exit();
    }
  }

  onKeyDown(e) {
    if (e.key === 'Escape' && this.active) {
      this.exit();
    }
  }
}
