import { drawFlight } from '../ui/flight.js'
import { fieldGuides } from '../ui/fieldbook.js'

const lesson = fieldGuides.find(guide => guide.id === 'camera-flight')
const root = document.querySelector('#motion')
const canvas = root.querySelector('#scene')
const context = canvas.getContext('2d')
const toggle = root.querySelector('#runLesson')
const toggleLabel = toggle.querySelector('span')
const seek = root.querySelector('#seekLesson')
const elapsed = root.querySelector('#lessonTime')
const parts = [...root.querySelectorAll('button[data-part]')]
const body = root.querySelector('#lessonBody')
const copy = root.querySelector('#lessonCopy')
const reduced = matchMedia('(prefers-reduced-motion: reduce)')

// The final six seconds demonstrate the actual camera timing at real speed.
const starts = [0, 8, 18, 24]
const duration = starts.at(-1)
const preview = [1, .9, .75]
const clock = time => '00:' + String(Math.floor(time)).padStart(2, '0')
let visible = false, playing = false, cover = true
let position = 0, part = -1, frame = 0, lastTime = 0

seek.min = '0'
seek.max = String(duration)
seek.step = '0.1'
canvas.setAttribute('role', 'img')
body.setAttribute('aria-live', 'polite')

function update() {
  const index = position < starts[1] ? 0 : position < starts[2] ? 1 : 2
  if (index !== part) {
    part = index
    const [title, detail] = lesson.steps[part]
    for (const button of parts) {
      button.setAttribute('aria-pressed', String(Number(button.dataset.part) === part))
    }
    body.textContent = detail
    canvas.setAttribute('aria-label', lesson.title + '，' + title)
  }
  const state = playing ? 'pause' : position >= duration ? 'replay' : 'play'
  const label = { play:'播放', pause:'暂停', replay:'重播' }[state]
  if (toggle.dataset.state !== state || toggleLabel.textContent !== label || !toggle.hasAttribute('aria-label')) {
    toggle.dataset.state = state
    toggleLabel.textContent = label
    toggle.setAttribute('aria-label', label + '讲解')
  }
  const stamp = clock(position) + ' / ' + clock(duration)
  if (seek.getAttribute('aria-valuetext') !== stamp) {
    elapsed.textContent = stamp
    seek.setAttribute('aria-valuetext', stamp)
  }
  seek.value = String(position)
  if (!visible || document.hidden || !context) return
  const t = cover ? preview[part] : (position - starts[part]) / (starts[part + 1] - starts[part])
  drawFlight(context, canvas.width, canvas.height, part, t)
}

function pause() {
  if (!playing) return
  cancelAnimationFrame(frame)
  playing = false
  update()
}

function tick(now) {
  if (!playing) return
  position = Math.min(duration, position + Math.max(0, now - lastTime) / 1000)
  lastTime = now
  if (position >= duration) return pause()
  update()
  frame = requestAnimationFrame(tick)
}

toggle.addEventListener('click', () => {
  if (playing) return pause()
  if (position >= duration) position = 0
  cover = false
  playing = true
  lastTime = performance.now()
  update()
  frame = requestAnimationFrame(tick)
})

for (const button of parts) {
  button.addEventListener('click', () => {
    if (reduced.matches) pause()
    position = starts[Number(button.dataset.part)]
    cover = !playing
    lastTime = performance.now()
    update()
  })
}
seek.addEventListener('input', () => {
  const value = seek.valueAsNumber
  pause()
  position = value
  cover = false
  update()
})

// Paint one still for full-page previews. Animate only after a visible, explicit play.
if(context)drawFlight(context, canvas.width, canvas.height, 0, preview[0])
if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver(entries => {
    visible = entries.at(-1).isIntersecting
    if (visible) update()
    else pause()
  })
  observer.observe(canvas)
} else {
  visible = true
}
document.addEventListener('visibilitychange', () => document.hidden ? pause() : update())
window.addEventListener('pagehide', pause)
reduced.addEventListener('change', pause)
update()

let resetCopy
const copyLabel = copy.querySelector('span')
const copyDefault = copyLabel.textContent
copy.addEventListener('click', async () => {
  clearTimeout(resetCopy)
  try {
    await navigator.clipboard.writeText(lesson.prompt)
    root.querySelector('.lesson-prompt')?.remove()
    copyLabel.textContent = '已复制'
  } catch {
    let field = root.querySelector('.lesson-prompt')
    if (!field) {
      field = document.createElement('textarea')
      field.className = 'lesson-prompt'
      field.setAttribute('aria-label', '运镜提示词')
      field.readOnly = true
      field.rows = 5
      field.value = lesson.prompt
      copy.after(field)
    }
    field.focus()
    field.select()
    copyLabel.textContent = '已选中，请手动复制'
  }
  resetCopy = setTimeout(() => { copyLabel.textContent = copyDefault }, 2500)
})
