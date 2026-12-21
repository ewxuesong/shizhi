(() => {
  const form = document.getElementById('login')
  const password = document.getElementById('password')
  const reveal = document.getElementById('reveal')
  const error = document.getElementById('error')
  function visible(show) {
    password.type = show ? 'text' : 'password'
    reveal.setAttribute('aria-label', show ? '隐藏令牌' : '显示令牌')
  }
  reveal.addEventListener('click', () => visible(password.type === 'password'))
  password.addEventListener('input', () => {
    error.textContent = ''
    password.removeAttribute('aria-invalid')
  })
  form.addEventListener('submit', event => {
    event.preventDefault()
    visible(false)
  })
  window.addEventListener('pagehide', () => {
    visible(false)
    password.value = ''
  })
})()
