import { ref, onUnmounted } from 'vue'
import { GameEngine } from '../game/GameEngine.js'
import { INITIAL_LIVES } from '../game/constants.js'

export function useGameEngine() {
  const engine = new GameEngine()

  const score = ref(0)
  const lives = ref(INITIAL_LIVES)
  const gameState = ref('idle')
  const gameResult = ref(null)

  let renderCb = null
  let animId = null
  let lastTime = 0

  function syncState() {
    score.value = engine.score
    lives.value = engine.lives
    gameState.value = engine.state
    gameResult.value = engine.result
  }

  function gameLoop(ts) {
    if (lastTime === 0) lastTime = ts
    const dt = (ts - lastTime) / 1000
    lastTime = ts

    engine.update(dt)
    syncState()
    renderCb?.()

    animId = requestAnimationFrame(gameLoop)
  }

  function startLoop() {
    lastTime = 0
    animId = requestAnimationFrame(gameLoop)
  }

  function onRender(cb) {
    renderCb = cb
  }

  function start() {
    engine.start()
    syncState()
  }

  function pause() {
    engine.pause()
    syncState()
  }

  function reset() {
    engine.reset()
    syncState()
  }

  // ---------- keyboard ----------

  function onKeyDown(e) {
    if (e.key === 'ArrowLeft' || e.key === 'Left' || e.key === 'a') {
      e.preventDefault()
      engine.movePaddle('left')
    } else if (e.key === 'ArrowRight' || e.key === 'Right' || e.key === 'd') {
      e.preventDefault()
      engine.movePaddle('right')
    } else if (e.key === ' ') {
      e.preventDefault()
      if (engine.state === 'playing') {
        pause()
      } else {
        start()
      }
    }
  }

  function onKeyUp(e) {
    if (
      e.key === 'ArrowLeft' || e.key === 'Left' || e.key === 'a' ||
      e.key === 'ArrowRight' || e.key === 'Right' || e.key === 'd'
    ) {
      e.preventDefault()
      engine.stopPaddle()
    }
  }

  // ---------- mouse / touch ----------

  function onPointerMove(x) {
    engine.movePaddleTo(x)
  }

  // start the rAF loop immediately (renders idle screen)
  startLoop()

  onUnmounted(() => {
    if (animId) cancelAnimationFrame(animId)
  })

  return {
    score,
    lives,
    gameState,
    gameResult,
    engine,
    start,
    pause,
    reset,
    onRender,
    onKeyDown,
    onKeyUp,
    onPointerMove,
  }
}
