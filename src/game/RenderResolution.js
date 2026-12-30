// Auto HD targets a 16.67 ms frame. Only the 3D drawing buffer is resized,
// so text, controls and the studio film stay at the panel's native resolution.
const TARGET = 60;
const frame = 1 / TARGET;

export class RenderResolution {
  constructor() {
    this.scale = 0;
    this.target = TARGET;
  }

  configure(renderer, width, height, deviceRatio, choice) {
    const native = Math.max(1, deviceRatio || 1);
    if (width < 1 || height < 1) return;
    if (this.choice === choice && this.width === width && this.height === height && this.native === native) return;
    Object.assign(this, {choice, width, height, native});
    this.resetWindow();
    this.good = 0;
    this.cooldown = 0;
    const scaleFor = pixels => Math.sqrt(pixels / (width * height));
    this.max = Math.min(native, 3, scaleFor(1850000));
    this.min = Math.min(this.max, scaleFor(555000), native > 1 ? 1.25 : .8);
    const start = Math.max(this.min, Math.min(this.max, scaleFor(810000)));
    this.apply(renderer, choice === 'auto' ? start :
      choice === 'native' ? native : Math.min(native, Number(choice) || 1));
  }

  resetWindow() {
    this.frames = this.seconds = this.late = 0;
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
    // A single slow asset upload should not trigger a resize and a
    // second stall. Consecutive missed frames still cut the pixel budget.
    this.seconds += Math.min(dt, frame*2);
    if (dt > frame * 1.47) this.late++;
    if (this.seconds < .85) return;
    const fps = this.frames / this.seconds;
    const late = this.late / this.frames;
    this.resetWindow();

    // Downshift on sustained pressure, ignoring a lone slow frame.
    // Give a recovered GPU time to settle before probing for sharper detail.
    let next = this.scale;
    if (fps < 57 || late > .09) {
      next = Math.max(this.min, this.scale * (fps < 47 ? .82 : .92));
      if (next - this.min < .055) next = this.min;
      this.cooldown = 6;
      this.good = 0;
    } else if (this.cooldown > 0) {
      this.cooldown--;
    } else if (fps >= 59.4 && late < .035) {
      if (++this.good >= 6) {
        next = Math.min(this.max, this.scale + .10);
        this.good = 0;
      }
    } else this.good = 0;
    if (Math.abs(next - this.scale) >= .01) this.apply(renderer, next);
  }
}
