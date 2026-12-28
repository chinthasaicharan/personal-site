import type { Direction } from '../engine/types'

export type InputEvent =
  | { kind: 'move'; dir: Direction }
  | { kind: 'action' }
  | { kind: 'menu' }

type InputListener = (evt: InputEvent) => void

export class InputMapper {
  private _listeners: InputListener[] = []
  private _pressed = new Set<string>()
  private _keydownHandler: (e: KeyboardEvent) => void
  private _keyupHandler:   (e: KeyboardEvent) => void

  constructor() {
    this._keydownHandler = (e: KeyboardEvent) => this._onKeyDown(e)
    this._keyupHandler   = (e: KeyboardEvent) => this._onKeyUp(e)
    window.addEventListener('keydown', this._keydownHandler)
    window.addEventListener('keyup',   this._keyupHandler)
  }

  mountTouchControls(root: HTMLElement) {
    root.querySelectorAll<HTMLElement>('.dpad-btn[data-dir]').forEach(btn => {
      const dir = btn.dataset.dir as Direction

      btn.addEventListener('touchstart', (e) => {
        e.preventDefault()
        btn.classList.add('pressed')
        this._emit({ kind: 'move', dir })
      }, { passive: false })

      btn.addEventListener('touchend', () => {
        btn.classList.remove('pressed')
      })
    })

    const actionBtn = root.querySelector<HTMLElement>('#touch-action')
    if (actionBtn) {
      actionBtn.addEventListener('touchstart', (e) => {
        e.preventDefault()
        this._emit({ kind: 'action' })
      }, { passive: false })
    }

    // Show touch controls on touch devices
    const isTouchDevice = window.matchMedia('(hover: none) and (pointer: coarse)').matches
    if (isTouchDevice) {
      root.classList.add('visible')
    }
  }

  on(listener: InputListener) {
    this._listeners.push(listener)
  }

  off(listener: InputListener) {
    this._listeners = this._listeners.filter(l => l !== listener)
  }

  destroy() {
    window.removeEventListener('keydown', this._keydownHandler)
    window.removeEventListener('keyup',   this._keyupHandler)
    this._listeners = []
  }

  private _emit(evt: InputEvent) {
    for (const l of this._listeners) l(evt)
  }

  private _onKeyDown(e: KeyboardEvent) {
    if (this._pressed.has(e.code)) return  // ignore held keys
    this._pressed.add(e.code)

    // Visual feedback on kbd elements
    document.querySelectorAll<HTMLElement>(`kbd[data-code="${e.code}"]`)
      .forEach(el => el.classList.add('pressed'))

    switch (e.code) {
      case 'ArrowUp':    case 'KeyW': this._emit({ kind: 'move', dir: 'up' });    e.preventDefault(); break
      case 'ArrowDown':  case 'KeyS': this._emit({ kind: 'move', dir: 'down' });  e.preventDefault(); break
      case 'ArrowLeft':  case 'KeyA': this._emit({ kind: 'move', dir: 'left' });  e.preventDefault(); break
      case 'ArrowRight': case 'KeyD': this._emit({ kind: 'move', dir: 'right' }); e.preventDefault(); break
      case 'Space': case 'Enter':     this._emit({ kind: 'action' });             e.preventDefault(); break
      case 'Escape':                  this._emit({ kind: 'menu' });                                   break
    }
  }

  private _onKeyUp(e: KeyboardEvent) {
    this._pressed.delete(e.code)
    document.querySelectorAll<HTMLElement>(`kbd[data-code="${e.code}"]`)
      .forEach(el => el.classList.remove('pressed'))
  }
}
