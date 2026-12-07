/**
 * Stereo Split-Screen VR fallback for iOS Safari / VR Box headsets without WebXR
 * and for desktop/laptop split-screen VR preview + 2-second gaze navigation.
 */
export class StereoVRController {
  constructor(sceneEl, { onEnter, onExit } = {}) {
    this.sceneEl = sceneEl;
    this.onEnter = onEnter;
    this.onExit = onExit;
    this.active = false;
    this.stereoCamera = new THREE.StereoCamera();
    this.stereoCamera.aspect = 0.5;
    this.stereoCamera.eyeSep = 0.064;
    this.originalRender = null;
    this.size = new THREE.Vector2();

    this.onFullscreenChange = this.onFullscreenChange.bind(this);
    this.onKeyDown = this.onKeyDown.bind(this);
  }

  enter() {
    if (this.active || !this.sceneEl || !this.sceneEl.renderer) return;

    const scene = this.sceneEl;
    const renderer = scene.renderer;
    this.active = true;
    this.originalRender = scene.render;

    const stereoCamera = this.stereoCamera;
    const size = this.size;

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

        renderer.getSize(size);
        const w = size.width;
        const h = size.height;
        const halfW = Math.floor(w / 2);

        stereoCamera.update(scene.camera);

        const prevAutoClear = renderer.autoClear;
        renderer.autoClear = false;
        renderer.setScissorTest(true);

        // Left eye
        renderer.setScissor(0, 0, halfW, h);
        renderer.setViewport(0, 0, halfW, h);
        renderer.clear();
        renderer.render(scene.object3D, stereoCamera.cameraL);

        // Right eye
        renderer.setScissor(halfW, 0, w - halfW, h);
        renderer.setViewport(halfW, 0, w - halfW, h);
        renderer.clear();
        renderer.render(scene.object3D, stereoCamera.cameraR);

        renderer.setScissorTest(false);
        renderer.setViewport(0, 0, w, h);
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

    renderer.getSize(this.size);
    renderer.setScissorTest(false);
    renderer.setViewport(0, 0, this.size.width, this.size.height);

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

    scene.resize();
    if (this.onExit) this.onExit();
  }

  onFullscreenChange() {
    // Allow Esc from fullscreen to cleanly exit stereo preview on desktop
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
