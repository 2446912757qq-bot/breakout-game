import {
  CANVAS_W, CANVAS_H,
  PADDLE_W, PADDLE_H, PADDLE_Y, PADDLE_SPEED,
  BALL_RADIUS, BALL_SPEED, BALL_MIN_VY,
  BRICK_ROWS, BRICK_COLS, BRICK_W, BRICK_H, BRICK_PAD, BRICK_TOP, BRICK_LEFT,
  INITIAL_LIVES, ROW_POINTS, ROW_COLORS,
} from './constants.js'

export class GameEngine {
  constructor() {
    this.state = 'idle' // idle | playing | paused | gameover
    this.result = null  // null | 'win' | 'lose'
    this.score = 0
    this.lives = INITIAL_LIVES

    this.paddle = { x: (CANVAS_W - PADDLE_W) / 2, y: PADDLE_Y }
    this.ball = { x: CANVAS_W / 2, y: PADDLE_Y - BALL_RADIUS - 5, vx: 0, vy: 0 }
    this.bricks = []

    this._paddleDir = null

    this._initBricks()
  }

  // ---------- brick grid ----------

  _initBricks() {
    this.bricks = []
    for (let row = 0; row < BRICK_ROWS; row++) {
      for (let col = 0; col < BRICK_COLS; col++) {
        this.bricks.push({
          x: BRICK_LEFT + col * (BRICK_W + BRICK_PAD),
          y: BRICK_TOP + row * (BRICK_H + BRICK_PAD),
          w: BRICK_W,
          h: BRICK_H,
          destroyed: false,
          points: ROW_POINTS[row],
          color: ROW_COLORS[row],
        })
      }
    }
  }

  _activeBricks() {
    return this.bricks.filter(b => !b.destroyed)
  }

  // ---------- ball ----------

  _resetBall() {
    this.ball.x = this.paddle.x + PADDLE_W / 2
    this.ball.y = PADDLE_Y - BALL_RADIUS - 5
    // launch at a random upward angle (±30° from straight up)
    const angle = (Math.random() * Math.PI / 3) - Math.PI / 6 // -30° to +30°
    this.ball.vx = BALL_SPEED * Math.sin(angle)
    this.ball.vy = -BALL_SPEED * Math.cos(angle)
  }

  // ---------- actions ----------

  start() {
    if (this.state === 'idle' || this.state === 'gameover') {
      this.score = 0
      this.lives = INITIAL_LIVES
      this._initBricks()
      this.paddle.x = (CANVAS_W - PADDLE_W) / 2
      this._resetBall()
      this.state = 'playing'
      this.result = null
    } else if (this.state === 'paused') {
      this.state = 'playing'
    }
  }

  pause() {
    if (this.state === 'playing') {
      this.state = 'paused'
    }
  }

  reset() {
    this.score = 0
    this.lives = INITIAL_LIVES
    this._initBricks()
    this.paddle.x = (CANVAS_W - PADDLE_W) / 2
    this._resetBall()
    this.state = 'idle'
    this.result = null
  }

  // ---------- input ----------

  movePaddle(dir) {
    this._paddleDir = dir
  }

  stopPaddle() {
    this._paddleDir = null
  }

  movePaddleTo(x) {
    this.paddle.x = Math.max(0, Math.min(CANVAS_W - PADDLE_W, x - PADDLE_W / 2))
  }

  // ---------- update ----------

  update(dt) {
    if (this.state !== 'playing') return

    // clamp delta to avoid huge jumps on tab-switch
    const dtc = Math.min(dt, 0.05)

    // move paddle
    if (this._paddleDir === 'left') {
      this.paddle.x = Math.max(0, this.paddle.x - PADDLE_SPEED * dtc)
    } else if (this._paddleDir === 'right') {
      this.paddle.x = Math.min(CANVAS_W - PADDLE_W, this.paddle.x + PADDLE_SPEED * dtc)
    }

    // move ball
    this.ball.x += this.ball.vx * dtc
    this.ball.y += this.ball.vy * dtc

    this._checkWallCollisions()
    this._checkPaddleCollision()
    this._checkBrickCollisions()
    this._checkBottom()
  }

  // ---------- collisions ----------

  _checkWallCollisions() {
    const b = this.ball
    // left / right
    if (b.x - BALL_RADIUS <= 0) {
      b.x = BALL_RADIUS
      b.vx = Math.abs(b.vx)
    } else if (b.x + BALL_RADIUS >= CANVAS_W) {
      b.x = CANVAS_W - BALL_RADIUS
      b.vx = -Math.abs(b.vx)
    }
    // top
    if (b.y - BALL_RADIUS <= 0) {
      b.y = BALL_RADIUS
      b.vy = Math.abs(b.vy)
    }
  }

  _checkBottom() {
    const b = this.ball
    if (b.y + BALL_RADIUS >= CANVAS_H) {
      this.lives--
      if (this.lives <= 0) {
        this.state = 'gameover'
        this.result = 'lose'
      } else {
        this._resetBall()
      }
    }
  }

  _checkPaddleCollision() {
    const b = this.ball
    const p = this.paddle

    // only collide when ball is moving downward
    if (b.vy <= 0) return

    // ball bottom edge below paddle top, and ball not already below paddle
    if (b.y + BALL_RADIUS < p.y) return
    if (b.y - BALL_RADIUS > p.y + PADDLE_H) return
    if (b.x + BALL_RADIUS < p.x) return
    if (b.x - BALL_RADIUS > p.x + PADDLE_W) return

    // hit! calculate reflection angle based on where ball hit the paddle
    const hitPos = (b.x - p.x) / PADDLE_W // 0..1
    const clampedHit = Math.max(0.05, Math.min(0.95, hitPos))
    const maxAngle = Math.PI / 2.8 // ~64°
    const angle = (clampedHit - 0.5) * maxAngle * 2

    const speed = Math.sqrt(b.vx * b.vx + b.vy * b.vy)
    b.vx = speed * Math.sin(angle)
    b.vy = -Math.max(speed * Math.cos(angle), BALL_MIN_VY)

    // push ball above paddle to prevent sticking
    b.y = p.y - BALL_RADIUS
  }

  _checkBrickCollisions() {
    const b = this.ball
    for (const brick of this.bricks) {
      if (brick.destroyed) continue

      // closest point on brick to ball center
      const cx = Math.max(brick.x, Math.min(b.x, brick.x + brick.w))
      const cy = Math.max(brick.y, Math.min(b.y, brick.y + brick.h))
      const dx = b.x - cx
      const dy = b.y - cy

      if (dx * dx + dy * dy >= BALL_RADIUS * BALL_RADIUS) continue

      // collision — determine which face was hit
      const overlapL = (b.x + BALL_RADIUS) - brick.x
      const overlapR = (brick.x + brick.w) - (b.x - BALL_RADIUS)
      const overlapT = (b.y + BALL_RADIUS) - brick.y
      const overlapB = (brick.y + brick.h) - (b.y - BALL_RADIUS)

      const minX = Math.min(overlapL, overlapR)
      const minY = Math.min(overlapT, overlapB)

      if (minX < minY) {
        b.vx = -b.vx
        // nudge ball out
        if (overlapL < overlapR) {
          b.x = brick.x - BALL_RADIUS
        } else {
          b.x = brick.x + brick.w + BALL_RADIUS
        }
      } else {
        b.vy = -b.vy
        if (overlapT < overlapB) {
          b.y = brick.y - BALL_RADIUS
        } else {
          b.y = brick.y + brick.h + BALL_RADIUS
        }
      }

      brick.destroyed = true
      this.score += brick.points

      // win check
      if (this._activeBricks().length === 0) {
        this.state = 'gameover'
        this.result = 'win'
      }
      break // only one brick per frame
    }
  }
}
