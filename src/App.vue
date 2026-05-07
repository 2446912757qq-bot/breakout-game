<template>
  <div class="app" @keydown="onKeyDown" @keyup="onKeyUp">
    <header class="header">
      <div class="header-left">
        <h1 class="title">BREAKOUT</h1>
      </div>
      <div class="header-center">
        <div class="stat">
          <span class="stat-label">SCORE</span>
          <span class="stat-value">{{ score }}</span>
        </div>
        <div class="stat">
          <span class="stat-label">LIVES</span>
          <span class="stat-value lives-value">
            <span v-for="i in lives" :key="i" class="heart">&#10084;</span>
            <span v-if="lives === 0" class="no-lives">&mdash;</span>
          </span>
        </div>
      </div>
      <div class="header-right">
        <button
          v-if="gameState === 'idle' || gameState === 'gameover'"
          class="btn btn-start"
          @click="start"
        >
          START
        </button>
        <button
          v-if="gameState === 'playing'"
          class="btn btn-pause"
          @click="pause"
        >
          PAUSE
        </button>
        <button
          v-if="gameState === 'paused'"
          class="btn btn-start"
          @click="start"
        >
          RESUME
        </button>
        <button
          v-if="gameState !== 'idle'"
          class="btn btn-reset"
          @click="reset"
        >
          RESET
        </button>
      </div>
    </header>

    <GameCanvas
      :engine="engine"
      :game-state="gameState"
      :game-result="gameResult"
      :on-render="onRender"
      :on-key-down="onKeyDown"
      :on-key-up="onKeyUp"
      :on-pointer-move="onPointerMove"
    />

    <footer class="footer">
      <span>Arrow Keys / A D &mdash; Move</span>
      <span>Space &mdash; Start / Pause</span>
    </footer>
  </div>
</template>

<script setup>
import { onMounted, onUnmounted } from 'vue'
import { useGameEngine } from './composables/useGameEngine.js'
import GameCanvas from './components/GameCanvas.vue'

const {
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
} = useGameEngine()

// Global keyboard listeners so the game is playable
// even when the canvas doesn't have focus
function onKeyDownGlobal(e) {
  onKeyDown(e)
}

function onKeyUpGlobal(e) {
  onKeyUp(e)
}

onMounted(() => {
  window.addEventListener('keydown', onKeyDownGlobal)
  window.addEventListener('keyup', onKeyUpGlobal)
})

onUnmounted(() => {
  window.removeEventListener('keydown', onKeyDownGlobal)
  window.removeEventListener('keyup', onKeyUpGlobal)
})
</script>

<style>
/* global */
* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

body {
  background: #0f0f1a;
  color: #e0e0e0;
  font-family: 'Segoe UI', system-ui, -apple-system, sans-serif;
}
</style>

<style scoped>
.app {
  display: flex;
  flex-direction: column;
  align-items: center;
  min-height: 100vh;
  padding: 16px 16px 8px;
  outline: none;
}

/* ---------- header ---------- */

.header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  max-width: 800px;
  margin-bottom: 12px;
  gap: 16px;
}

.header-left {
  flex: 0 0 auto;
}

.title {
  font-size: 22px;
  font-weight: 800;
  letter-spacing: 6px;
  background: linear-gradient(135deg, #e94560, #ff6b81);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}

.header-center {
  display: flex;
  gap: 28px;
}

.stat {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
}

.stat-label {
  font-size: 10px;
  letter-spacing: 3px;
  color: #666;
  font-weight: 600;
}

.stat-value {
  font-size: 20px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}

.lives-value {
  display: flex;
  gap: 3px;
}

.heart {
  font-size: 16px;
  color: #e94560;
  filter: drop-shadow(0 0 3px rgba(233, 69, 96, 0.5));
}

.no-lives {
  color: #555;
}

.header-right {
  flex: 0 0 auto;
  display: flex;
  gap: 8px;
}

/* ---------- buttons ---------- */

.btn {
  padding: 8px 18px;
  border: none;
  border-radius: 6px;
  font-size: 13px;
  font-weight: 700;
  letter-spacing: 2px;
  cursor: pointer;
  transition: transform 0.1s, box-shadow 0.1s, opacity 0.2s;
}

.btn:active {
  transform: scale(0.96);
}

.btn-start {
  background: linear-gradient(135deg, #2ed573, #1abc9c);
  color: #fff;
  box-shadow: 0 2px 12px rgba(46, 213, 115, 0.3);
}

.btn-pause {
  background: linear-gradient(135deg, #ffa502, #ff6348);
  color: #fff;
  box-shadow: 0 2px 12px rgba(255, 165, 2, 0.3);
}

.btn-reset {
  background: transparent;
  color: #888;
  border: 1px solid #333;
}

.btn-reset:hover {
  color: #ccc;
  border-color: #555;
}

/* ---------- footer ---------- */

.footer {
  margin-top: 10px;
  display: flex;
  gap: 24px;
  font-size: 12px;
  color: #444;
  letter-spacing: 0.5px;
}

/* ---------- responsive ---------- */

@media (max-width: 600px) {
  .header {
    flex-wrap: wrap;
    justify-content: center;
    gap: 8px;
  }

  .header-center {
    order: 3;
    width: 100%;
    justify-content: center;
  }

  .title {
    font-size: 18px;
    letter-spacing: 4px;
  }

  .footer {
    flex-direction: column;
    align-items: center;
    gap: 4px;
  }
}
</style>
