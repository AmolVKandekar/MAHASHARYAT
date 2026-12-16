// The viewport is measured in CSS pixels. Phone panels often have 2–4
// physical pixels per CSS pixel, so a fixed 1x buffer gets stretched.
export class RenderResolution {
  constructor() {
    this.scale = 0;
  }

  configure(renderer, width, height, deviceRatio, choice) {
    const native = Math.max(1, deviceRatio || 1);
    if (width < 1 || height < 1) return;
    if (this.choice === choice && this.width === width && this.height === height && this.native === native) return;
    Object.assign(this, { choice, width, height, native, frames:0, seconds:0 });
    this.max = Math.min(native, 3, Math.sqrt(2100000 / (width*height)));
    this.min = Math.min(this.max, 1.5);
    const start = Math.max(this.min, Math.min(this.max, Math.sqrt(1350000 / (width*height))));
    this.apply(renderer, choice === 'auto' ? start :
      choice === 'native' ? native : Math.min(native, Number(choice) || 1));
  }

  apply(renderer, scale) {
    this.scale = scale;
    renderer.setDrawingBufferSize(this.width, this.height, scale);
    renderer.domElement.style.width = this.width + 'px';
    renderer.domElement.style.height = this.height + 'px';
  }

  sample(renderer, dt) {
    if (this.choice !== 'auto' || this.max === this.min || dt <= 0 || dt > .25) return;
    this.frames++;
    this.seconds += dt;
    // Require sustained pressure or sustained spare capacity. Changing
    // resolution only between windows avoids flicker and repeated GPU work.
    if (this.seconds < 2) return;
    const fps = this.frames/this.seconds;
    this.frames = this.seconds = 0;
    let next = this.scale;
    if (fps < 30) next = Math.max(this.min, this.scale - .25);
    if (fps > 46) next = Math.min(this.max, this.scale + .125);
    if (Math.abs(next-this.scale) > .02) this.apply(renderer,next);
  }
}
