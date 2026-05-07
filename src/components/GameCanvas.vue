<template>
  <div ref="wrapperRef" class="canvas-wrapper">
    <canvas
      ref="canvasRef"
      :width="CANVAS_W * dpr"
      :height="CANVAS_H * dpr"
      :style="canvasStyle"
      tabindex="0"
      @pointermove="onCanvasPointer"
      @pointerdown="onCanvasPointer"
      @keydown="onCanvasKeyDown"
      @keyup="onCanvasKeyUp"
    />
    <div v-if="showInstructions" class="mobile-hint">
      Tap or press SPACE to start &middot; Swipe to move paddle
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted, watch } from 'vue'
import {
  CANVAS_W, CANVAS_H,
  PADDLE_W, PADDLE_H, PADDLE_RADIUS,
  BALL_RADIUS,
  BRICK_H,
} from '../game/constants.js'

const props = defineProps({
  engine: { type: Object, required: true },
  gameState: { type: String, required: true },
  gameResult: { type: String, default: null },
  onRender: { type: Function, required: true },
  onKeyDown: { type: Function, required: true },
  onKeyUp: { type: Function, required: true },
  onPointerMove: { type: Function, required: true },
})

const canvasRef = ref(null)
const wrapperRef = ref(null)
const dpr = ref(2)

const showInstructions = computed(() =>
  props.gameState === 'idle' || props.gameState === 'gameover'
)

// responsive scale
const wrapperW = ref(CANVAS_W)
const wrapperH = ref(CANVAS_H)

const canvasStyle = computed(() => ({
  width: `${wrapperW.value}px`,
  height: `${wrapperH.value}px`,
}))

function updateSize() {
  const maxW = window.innerWidth - 32
  const maxH = window.innerHeight - 160
  const scale = Math.min(maxW / CANVAS_W, maxH / CANVAS_H, 1)
  wrapperW.value = Math.floor(CANVAS_W * scale)
  wrapperH.value = Math.floor(CANVAS_H * scale)
  dpr.value = Math.min(window.devicePixelRatio || 1, 2)
}
updateSize()

// ---------- rendering ----------

function drawRoundRect(ctx, x, y, w, h, r) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.lineTo(x + w - r, y)
  ctx.arcTo(x + w, y, x + w, y + r, r)
  ctx.lineTo(x + w, y + h - r)
  ctx.arcTo(x + w, y + h, x + w - r, y + h, r)
  ctx.lineTo(x + r, y + h)
  ctx.arcTo(x, y + h, x, y + h - r, r)
  ctx.lineTo(x, y + r)
  ctx.arcTo(x, y, x + r, y, r)
  ctx.closePath()
}

function render() {
  const canvas = canvasRef.value
  if (!canvas) return
  const ctx = canvas.getContext('2d')
  const eng = props.engine
  const scale = dpr.value

  ctx.save()
  ctx.scale(scale, scale)

  // --- background ---
  const bg = ctx.createLinearGradient(0, 0, 0, CANVAS_H)
  bg.addColorStop(0, '#1a1a3e')
  bg.addColorStop(1, '#0d0d1f')
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H)

  // --- bricks ---
  for (const brick of eng.bricks) {
    if (brick.destroyed) continue
    const { x, y, w, h, color } = brick

    // shadow
    ctx.fillStyle = 'rgba(0,0,0,0.3)'
    ctx.fillRect(x + 2, y + 2, w, h)

    // body
    ctx.fillStyle = color
    ctx.fillRect(x, y, w, h)

    // top highlight
    ctx.fillStyle = 'rgba(255,255,255,0.25)'
    ctx.fillRect(x, y, w, 3)

    // inner gradient for depth
    const grad = ctx.createLinearGradient(x, y, x, y + h)
    grad.addColorStop(0, 'rgba(255,255,255,0.15)')
    grad.addColorStop(0.5, 'rgba(255,255,255,0)')
    grad.addColorStop(1, 'rgba(0,0,0,0.2)')
    ctx.fillStyle = grad
    ctx.fillRect(x, y, w, h)
  }

  // --- paddle ---
  const p = eng.paddle
  const pGrad = ctx.createLinearGradient(p.x, p.y, p.x, p.y + PADDLE_H)
  pGrad.addColorStop(0, '#ff6b81')
  pGrad.addColorStop(0.5, '#e94560')
  pGrad.addColorStop(1, '#c23152')
  ctx.fillStyle = pGrad
  drawRoundRect(ctx, p.x, p.y, PADDLE_W, PADDLE_H, PADDLE_RADIUS)
  ctx.fill()

  // paddle highlight
  ctx.fillStyle = 'rgba(255,255,255,0.2)'
  drawRoundRect(ctx, p.x, p.y, PADDLE_W, PADDLE_H / 2, PADDLE_RADIUS)
  ctx.fill()

  // --- ball ---
  const b = eng.ball
  // glow
  const glow = ctx.createRadialGradient(b.x, b.y, 0, b.x, b.y, BALL_RADIUS * 2.5)
  glow.addColorStop(0, 'rgba(255,255,255,0.4)')
  glow.addColorStop(0.4, 'rgba(255,255,255,0.1)')
  glow.addColorStop(1, 'rgba(255,255,255,0)')
  ctx.fillStyle = glow
  ctx.beginPath()
  ctx.arc(b.x, b.y, BALL_RADIUS * 2.5, 0, Math.PI * 2)
  ctx.fill()

  // ball body
  const ballGrad = ctx.createRadialGradient(b.x - 2, b.y - 2, 1, b.x, b.y, BALL_RADIUS)
  ballGrad.addColorStop(0, '#ffffff')
  ballGrad.addColorStop(0.7, '#e8e8e8')
  ballGrad.addColorStop(1, '#b0b0b0')
  ctx.fillStyle = ballGrad
  ctx.beginPath()
  ctx.arc(b.x, b.y, BALL_RADIUS, 0, Math.PI * 2)
  ctx.fill()

  // --- overlays ---
  if (eng.state === 'idle') {
    drawOverlay(ctx, '打 砖 块', [
      'Press SPACE or click START',
      'Use ← → or A/D to move paddle',
    ])
  } else if (eng.state === 'paused') {
    drawOverlay(ctx, '暂 停', ['Press SPACE to resume'])
  } else if (eng.state === 'gameover') {
    if (eng.result === 'win') {
      drawOverlay(ctx, '恭 喜 通 关 !', [`Score: ${eng.score}`, 'Press SPACE to play again'])
    } else {
      drawOverlay(ctx, '游 戏 结 束', [`Score: ${eng.score}`, 'Press SPACE to try again'])
    }
  }

  ctx.restore()
}

function drawOverlay(ctx, title, lines) {
  ctx.fillStyle = 'rgba(0, 0, 0, 0.55)'
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H)

  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'

  ctx.fillStyle = '#ffffff'
  ctx.font = 'bold 40px "Segoe UI", system-ui, sans-serif'
  ctx.fillText(title, CANVAS_W / 2, CANVAS_H / 2 - 30)

  ctx.font = '16px "Segoe UI", system-ui, sans-serif'
  ctx.fillStyle = '#cccccc'
  lines.forEach((line, i) => {
    ctx.fillText(line, CANVAS_W / 2, CANVAS_H / 2 + 20 + i * 28)
  })
}

// ---------- events ----------

function onCanvasPointer(e) {
  const rect = canvasRef.value.getBoundingClientRect()
  const scaleX = CANVAS_W / rect.width
  const x = (e.clientX - rect.left) * scaleX
  props.onPointerMove(x)
}

function onCanvasKeyDown(e) {
  props.onKeyDown(e)
}

function onCanvasKeyUp(e) {
  props.onKeyUp(e)
}

// keep canvas focused for keyboard
function keepFocus() {
  canvasRef.value?.focus()
}

onMounted(() => {
  props.onRender(render)
  updateSize()

  window.addEventListener('resize', updateSize)
  canvasRef.value?.addEventListener('click', keepFocus)
  canvasRef.value?.focus()
})

onUnmounted(() => {
  window.removeEventListener('resize', updateSize)
})
</script>

<style scoped>
.canvas-wrapper {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
}

canvas {
  display: block;
  border-radius: 8px;
  box-shadow: 0 0 40px rgba(233, 69, 96, 0.15), 0 8px 32px rgba(0, 0, 0, 0.4);
  outline: none;
  cursor: none;
}

.mobile-hint {
  color: #666;
  font-size: 13px;
  letter-spacing: 0.5px;
}

@media (max-width: 840px) {
  .mobile-hint {
    display: block;
  }
}

@media (min-width: 841px) {
  .mobile-hint {
    display: none;
  }
}
</style>
