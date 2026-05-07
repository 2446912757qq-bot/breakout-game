export const CANVAS_W = 800
export const CANVAS_H = 600

export const PADDLE_W = 110
export const PADDLE_H = 14
export const PADDLE_Y = CANVAS_H - 40
export const PADDLE_SPEED = 480 // px per second
export const PADDLE_RADIUS = 7

export const BALL_RADIUS = 7
export const BALL_SPEED = 360 // px per second
export const BALL_MIN_VY = 80 // prevent overly horizontal bouncing

export const BRICK_ROWS = 5
export const BRICK_COLS = 10
export const BRICK_W = 66
export const BRICK_H = 22
export const BRICK_PAD = 5
export const BRICK_TOP = 65
export const BRICK_LEFT = (CANVAS_W - BRICK_COLS * (BRICK_W + BRICK_PAD) + BRICK_PAD) / 2

export const INITIAL_LIVES = 3

// Points per row, from top (hardest to reach) to bottom
export const ROW_POINTS = [50, 40, 30, 20, 10]

// Brick colors per row
export const ROW_COLORS = [
  '#ff4757', // red
  '#ff6b81', // pink
  '#ffa502', // orange
  '#2ed573', // green
  '#1e90ff', // blue
]
