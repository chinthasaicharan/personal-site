import type { Scene } from '../engine/types'

export class SceneManager {
  private _stack: Scene[] = []
  private _rafId = 0
  private _lastTime = 0
  private _ctx: CanvasRenderingContext2D
  private _w: number
  private _h: number

  constructor(ctx: CanvasRenderingContext2D, w: number, h: number) {
    this._ctx = ctx
    this._w = w
    this._h = h
  }

  resize(w: number, h: number) {
    this._w = w
    this._h = h
  }

  push(scene: Scene) {
    this._stack.push(scene)
    scene.enter()
  }

  replace(scene: Scene) {
    const top = this._stack.pop()
    top?.exit()
    this._stack.push(scene)
    scene.enter()
  }

  pop() {
    const top = this._stack.pop()
    top?.exit()
  }

  start() {
    this._lastTime = performance.now()
    this._loop(this._lastTime)
  }

  stop() {
    cancelAnimationFrame(this._rafId)
  }

  private _loop = (now: number) => {
    const dt = Math.min((now - this._lastTime) / 1000, 0.1)
    this._lastTime = now

    const scene = this._stack[this._stack.length - 1]
    if (scene) {
      scene.update(dt)
      this._ctx.clearRect(0, 0, this._w, this._h)
      scene.render(this._ctx, this._w, this._h)
    }

    this._rafId = requestAnimationFrame(this._loop)
  }
}
