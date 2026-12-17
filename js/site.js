(function () {
  const navToggle = document.getElementById('navToggle')
  const siteNav = document.getElementById('siteNav')
  if (navToggle && siteNav) {
    navToggle.addEventListener('click', function () {
      const open = siteNav.classList.toggle('is-open')
      navToggle.setAttribute('aria-expanded', open ? 'true' : 'false')
    })
    siteNav.querySelectorAll('a').forEach(function (link) {
      link.addEventListener('click', function () {
        siteNav.classList.remove('is-open')
        navToggle.setAttribute('aria-expanded', 'false')
      })
    })
  }

  function selectElementText(el) {
    if (!el) return
    const range = document.createRange()
    range.selectNodeContents(el)
    const selection = window.getSelection()
    if (!selection) return
    selection.removeAllRanges()
    selection.addRange(range)
  }

  document.querySelectorAll('[data-copy-text]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      const text = btn.getAttribute('data-copy-text') || ''
      const targetId = btn.getAttribute('data-copy-target')
      const target = targetId ? document.getElementById(targetId) : null
      const statusId = btn.getAttribute('data-copy-status')
      const status = statusId ? document.getElementById(statusId) : null

      function markCopied() {
        btn.textContent = '已複製'
        if (status) {
          status.hidden = false
          status.textContent = '已複製'
        }
      }

      if (!navigator.clipboard || !navigator.clipboard.writeText) {
        selectElementText(target)
        return
      }

      navigator.clipboard.writeText(text).then(markCopied).catch(function () {
        selectElementText(target)
      })
    })
  })

  const cfg = window.RishuntangSiteConfig
  if (!cfg) return

  function applyHrefKeys(scope) {
    const root = scope || document
    root.querySelectorAll('[data-href-key]').forEach(function (el) {
      const key = el.getAttribute('data-href-key')
      const raw = cfg.links[key]
      const url =
        key === 'email' && raw && !String(raw).startsWith('mailto:')
          ? 'mailto:' + raw
          : raw
      if (!url) {
        el.classList.add('is-disabled')
        el.setAttribute('aria-disabled', 'true')
        if (el.tagName === 'A') {
          el.removeAttribute('href')
          el.addEventListener('click', function (e) {
            e.preventDefault()
          })
        }
        return
      }
      if (el.tagName === 'A') {
        el.href = url
        if (url.startsWith('http')) {
          el.target = '_blank'
          el.rel = 'noopener noreferrer'
        }
      }
    })
  }

  applyHrefKeys()

  function renderAbout() {
    const about = cfg.about
    if (!about) return

    const subtitleEl = document.getElementById('aboutSubtitle')
    if (subtitleEl && about.subtitle) subtitleEl.textContent = about.subtitle

    const proseEl = document.getElementById('aboutProse')
    if (proseEl && Array.isArray(about.paragraphs)) {
      proseEl.innerHTML = about.paragraphs
        .map(function (text) {
          return '<p>' + escapeHtml(text) + '</p>'
        })
        .join('')
    }

    const listEl = document.getElementById('aboutHighlights')
    if (listEl && Array.isArray(about.highlights) && about.highlights.length) {
      listEl.innerHTML = about.highlights
        .map(function (item) {
          const title = item && item.title ? escapeHtml(item.title) : ''
          const text = item && item.text ? escapeHtml(item.text) : ''
          if (!title && !text) return ''
          return (
            '<li class="about-highlight-item">' +
            (title ? '<strong>' + title + '</strong>' : '') +
            (text ? '<span>' + text + '</span>' : '') +
            '</li>'
          )
        })
        .filter(Boolean)
        .join('')
    }
  }

  function escapeHtml(text) {
    return String(text)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
  }

  function parseTiktokVideoId(input) {
    if (!input) return ''
    const match = String(input).match(/\/video\/(\d+)/)
    return match ? match[1] : ''
  }

  function renderTiktokEmbeds() {
    const root = document.getElementById('tiktokEmbeds')
    if (!root) return

    const items = Array.isArray(cfg.tiktokEmbeds) ? cfg.tiktokEmbeds : []
    const entries = items
      .map(function (item) {
        const rawUrl = item && item.url ? String(item.url).trim() : ''
        const videoId = parseTiktokVideoId(rawUrl)
        if (!videoId) return null
        const pageUrl = rawUrl.split('?')[0]
        return {
          videoId: videoId,
          pageUrl: pageUrl,
          title: item.title || 'TikTok 影片',
        }
      })
      .filter(Boolean)

    if (!entries.length) {
      root.innerHTML =
        '<p class="video-empty">TikTok 需貼上<strong>單支影片</strong>網址才能內嵌（無法直接內嵌直播或整個帳號）。請在 <code>js/site-config.js</code> 的 <code>tiktokEmbeds</code> 加入影片連結，或<a data-href-key="tiktok" href="' +
        escapeHtml(cfg.links.tiktok || '#') +
        '">前往 TikTok</a>觀看。</p>'
      return
    }

    const covers = {
      '7629953816779099399': './assets/tiktok-7629953816779099399.jpg',
    }

    root.innerHTML = entries
      .map(function (item) {
        const cover = covers[item.videoId]
        const image = cover
          ? '<img src="' +
            escapeHtml(cover) +
            '" alt="" onerror="this.remove()">'
          : ''
        return (
          '<figure class="video-item tiktok-item">' +
          '<div class="tiktok-embed-wrap">' +
          '<button type="button" class="tiktok-poster" data-video-id="' +
          escapeHtml(item.videoId) +
          '" data-title="' +
          escapeHtml(item.title) +
          '">' +
          image +
          '<span class="tiktok-play" aria-hidden="true"></span>' +
          '<span class="visually-hidden">播放 TikTok 影片</span>' +
          '</button>' +
          '</div>' +
          '<p class="video-caption">' +
          '<a href="' +
          escapeHtml(item.pageUrl) +
          '" target="_blank" rel="noopener noreferrer">若無法播放，請在 TikTok 開啟此影片</a>' +
          '</p>' +
          '</figure>'
        )
      })
      .join('')

    root.addEventListener('click', function (event) {
      const btn = event.target.closest('.tiktok-poster')
      if (!btn || !root.contains(btn)) return
      const videoId = btn.getAttribute('data-video-id')
      const title = btn.getAttribute('data-title') || 'TikTok 影片'
      const wrap = btn.parentNode
      if (!videoId || !wrap) return
      wrap.classList.add('is-playing')
      wrap.innerHTML =
        '<iframe class="tiktok-embed-frame" src="https://www.tiktok.com/player/v1/' +
        escapeHtml(videoId) +
        '?autoplay=1" title="' +
        escapeHtml(title) +
        '" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>'
    })
  }

  renderAbout()
  renderTiktokEmbeds()
  applyHrefKeys(document.getElementById('videos'))
})()
