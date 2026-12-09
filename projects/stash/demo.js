(function () {
  'use strict';

  const sampleItems = [
    {
      id: 'item-1',
      type: 'article',
      title: 'Designing Local-First Sync Engines',
      source: 'inkandswitch.com',
      readTime: '8 min read',
      tags: ['architecture', 'offline', 'sync'],
      highlighted: true,
      archived: false,
      body: [
        'Local-first software keeps the primary copy of your data on your own device, allowing instant reads and writes even when offline.',
        'When connectivity returns, a deterministic sync engine reconciles changes without overwriting your work.',
        'By pairing offline-ready storage with a lightweight self-hosted backend, personal tools like Stash remain fast, resilient, and completely under your control.'
      ],
      highlightPassage:
        'Local-first software keeps the primary copy of your data on your own device, allowing instant reads and writes even when offline.'
    },
    {
      id: 'item-2',
      type: 'youtube',
      title: 'How Postgres Full-Text Search Works Under the Hood',
      source: 'youtube.com',
      readTime: '14 min transcript',
      tags: ['postgres', 'search', 'youtube'],
      highlighted: false,
      archived: false,
      body: [
        '[00:01:12] Most developers reach for an external search cluster too early. PostgreSQL tsvector columns and GIN indexes handle personal knowledge libraries cleanly inside one database.',
        '[00:04:45] By caching YouTube transcripts directly onto each saved record, Stash lets you search video takeaways alongside your web articles and highlights.',
        '[00:09:20] And because the transcript is stored once on first extraction, future Listen Later episodes and offline reading sessions reuse it without another lookup.'
      ],
      highlightPassage:
        'PostgreSQL tsvector columns and GIN indexes handle personal knowledge libraries cleanly inside one database.'
    },
    {
      id: 'item-3',
      type: 'highlight',
      title: 'The Art of Doing Science and Engineering',
      source: 'Kindle Highlights',
      readTime: '3 highlights',
      tags: ['kindle', 'books', 'notes'],
      highlighted: false,
      archived: false,
      body: [
        '\u201cIt is not enough to just read; you must actively question, summarize, and connect ideas across domains.\u201d',
        '\u201cLuck favors the prepared mind\u2014the habits you build around reading and reviewing notes compound over years.\u201d',
        'Imported from Kindle My Clippings.txt and indexed alongside your web articles for unified full-text search.'
      ],
      highlightPassage:
        '\u201cIt is not enough to just read; you must actively question, summarize, and connect ideas across domains.\u201d'
    }
  ];

  const podcastEpisode = {
    title: 'Daily Digest: Two-Host AI Podcast',
    duration: 270,
    chapters: [
      { id: 'ch-1', time: 0, label: '00:00', title: 'Intro & Reading Queue' },
      { id: 'ch-2', time: 45, label: '00:45', title: 'Local-First Sync Engines' },
      { id: 'ch-3', time: 135, label: '02:15', title: 'Postgres Full-Text Search' },
      { id: 'ch-4', time: 220, label: '03:40', title: 'Kindle Highlights Recap' }
    ],
    transcript: [
      {
        start: 0,
        end: 45,
        speaker: 'Maya',
        text: 'Welcome back to your Stash Daily Digest. Today we pulled two unread saves and a fresh Kindle highlight from your library.'
      },
      {
        start: 45,
        end: 95,
        speaker: 'Alex',
        text: 'First up is Designing Local-First Sync Engines. The big takeaway is keeping a readable local copy on device so commuting offline feels seamless.'
      },
      {
        start: 95,
        end: 135,
        speaker: 'Maya',
        text: 'Right\u2014and queueing new saves while offline means you never lose a link just because your signal drops.'
      },
      {
        start: 135,
        end: 220,
        speaker: 'Alex',
        text: 'Next, your YouTube transcript on PostgreSQL full-text search shows why tsvector and GIN indexes keep articles and video transcripts searchable without extra infrastructure.'
      },
      {
        start: 220,
        end: 270,
        speaker: 'Maya',
        text: 'Wrapping up with your Kindle highlight from Hamming: reading only pays off when you revisit and connect ideas across domains.'
      }
    ]
  };

  let activeFilter = 'all';
  let selectedId = 'item-1';
  let currentView = 'reader';
  let readerFontSize = 16;
  let isPlaying = false;
  let playbackTimer = null;
  let currentSeconds = 74;

  const libraryListEl = document.getElementById('stash-library-list');
  const libraryCountEl = document.getElementById('stash-library-count');
  const readerContentEl = document.getElementById('stash-reader-content');
  const searchInputEl = document.getElementById('stash-demo-search');
  const quickSaveForm = document.getElementById('stash-quick-save-form');
  const quickSaveInput = document.getElementById('stash-quick-save-input');
  const filterTabs = document.querySelectorAll('.jt-demo-filter-tab');
  const viewReaderBtn = document.getElementById('stash-view-reader-btn');
  const viewListenBtn = document.getElementById('stash-view-listen-btn');
  const readerControls = document.getElementById('stash-reader-controls');
  const fontDecBtn = document.getElementById('stash-font-dec-btn');
  const fontIncBtn = document.getElementById('stash-font-inc-btn');
  const highlightBtn = document.getElementById('stash-highlight-btn');
  const archiveBtn = document.getElementById('stash-archive-btn');
  const audioPlayBtn = document.getElementById('stash-audio-play-btn');
  const playIcon = document.getElementById('stash-play-icon');
  const pauseIcon = document.getElementById('stash-pause-icon');
  const audioTimeEl = document.getElementById('stash-audio-time');
  const audioScrubber = document.getElementById('stash-audio-scrubber');

  if (!libraryListEl || !readerContentEl) {
    return;
  }

  function escapeHtml(value) {
    return String(value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatTime(totalSeconds) {
    const clamped = Math.max(0, Math.min(podcastEpisode.duration, Math.floor(totalSeconds)));
    const mins = Math.floor(clamped / 60);
    const secs = clamped % 60;
    return String(mins).padStart(2, '0') + ':' + String(secs).padStart(2, '0');
  }

  function getSelectedItem() {
    return sampleItems.find(function (item) {
      return item.id === selectedId;
    }) || sampleItems[0];
  }

  function getBadgeLabel(type) {
    if (type === 'article') return 'Article';
    if (type === 'youtube') return 'YouTube';
    return 'Highlight';
  }

  function updateToolbarControls() {
    const item = getSelectedItem();
    if (!item) return;

    fontDecBtn.disabled = readerFontSize <= 14;
    fontIncBtn.disabled = readerFontSize >= 22;

    highlightBtn.classList.toggle('is-active', Boolean(item.highlighted));
    highlightBtn.setAttribute('aria-pressed', String(Boolean(item.highlighted)));
    highlightBtn.textContent = item.highlighted ? 'Highlighted' : 'Highlight';

    archiveBtn.classList.toggle('is-active', Boolean(item.archived));
    archiveBtn.setAttribute('aria-pressed', String(Boolean(item.archived)));
    archiveBtn.textContent = item.archived ? 'Archived' : 'Archive';
  }

  function renderLibrary() {
    const query = searchInputEl.value.trim().toLowerCase();
    const filtered = sampleItems.filter(function (item) {
      const matchesFilter = activeFilter === 'all' || item.type === activeFilter;
      if (!matchesFilter) return false;
      if (!query) return true;
      const haystack = [
        item.title,
        item.source,
        getBadgeLabel(item.type),
        (item.tags || []).join(' '),
        item.body.join(' ')
      ]
        .join(' ')
        .toLowerCase();
      return haystack.indexOf(query) !== -1;
    });

    libraryCountEl.textContent = filtered.length + (filtered.length === 1 ? ' item' : ' items');

    if (filtered.length === 0) {
      libraryListEl.innerHTML =
        '<p class="jt-demo-empty">No matching saves found. Try another search or filter.</p>';
      return;
    }

    libraryListEl.innerHTML = filtered
      .map(function (item) {
        const isSelected = item.id === selectedId;
        const archivedPill = item.archived
          ? '<span class="jt-demo-archived-pill">Archived</span>'
          : '';
        return (
          '<button type="button" data-id="' +
          escapeHtml(item.id) +
          '" class="jt-demo-item' +
          (isSelected ? ' is-selected' : '') +
          (item.archived ? ' is-archived' : '') +
          '">' +
          '<div class="jt-demo-item-top">' +
          '<span class="jt-demo-badge">' +
          escapeHtml(getBadgeLabel(item.type)) +
          '</span>' +
          '<span class="jt-demo-meta">' +
          archivedPill +
          escapeHtml(item.readTime) +
          '</span>' +
          '</div>' +
          '<p class="jt-demo-item-title">' +
          escapeHtml(item.title) +
          '</p>' +
          '<p class="jt-demo-item-source">' +
          escapeHtml(item.source) +
          '</p>' +
          '</button>'
        );
      })
      .join('');

    libraryListEl.querySelectorAll('.jt-demo-item').forEach(function (btn) {
      btn.addEventListener('click', function () {
        selectedId = btn.getAttribute('data-id');
        if (currentView !== 'reader') {
          setView('reader');
        } else {
          renderLibrary();
          renderRightPane();
        }
      });
    });
  }

  function renderListenLater() {
    const activeChapter = podcastEpisode.chapters.reduce(function (current, chapter) {
      return currentSeconds >= chapter.time ? chapter : current;
    }, podcastEpisode.chapters[0]);

    const chaptersHtml = podcastEpisode.chapters
      .map(function (chapter) {
        const isCurrent = activeChapter && activeChapter.id === chapter.id;
        return (
          '<button type="button" class="jt-demo-chapter' +
          (isCurrent ? ' is-active' : '') +
          '" data-time="' +
          chapter.time +
          '">' +
          '<span class="jt-demo-chapter-time">' +
          escapeHtml(chapter.label) +
          '</span>' +
          '<span class="jt-demo-chapter-title">' +
          escapeHtml(chapter.title) +
          '</span>' +
          '</button>'
        );
      })
      .join('');

    const transcriptHtml = podcastEpisode.transcript
      .map(function (line) {
        const isActive = currentSeconds >= line.start && currentSeconds < line.end;
        return (
          '<div class="jt-demo-dialogue-line' +
          (isActive ? ' is-active' : '') +
          '" data-start="' +
          line.start +
          '">' +
          '<span class="jt-demo-speaker">' +
          escapeHtml(line.speaker) +
          '</span>' +
          '<p class="jt-demo-dialogue-text">' +
          escapeHtml(line.text) +
          '</p>' +
          '</div>'
        );
      })
      .join('');

    readerContentEl.innerHTML =
      '<div class="jt-demo-listen">' +
      '<span class="jt-demo-kicker">Listen Later &middot; AI Podcast Feed</span>' +
      '<h3 class="jt-serif jt-demo-listen-title">' +
      escapeHtml(podcastEpisode.title) +
      '</h3>' +
      '<p class="jt-demo-listen-desc">' +
      'Stash groups your recent unarchived saves and YouTube transcripts into a chaptered, two-host podcast published to a private RSS feed.' +
      '</p>' +
      '<div class="jt-demo-subblock">' +
      '<p class="jt-demo-subblock-label">Chapters</p>' +
      '<div class="jt-demo-chapters">' +
      chaptersHtml +
      '</div>' +
      '</div>' +
      '<div class="jt-demo-subblock">' +
      '<p class="jt-demo-subblock-label">Dialogue Transcript</p>' +
      '<div class="jt-demo-transcript">' +
      transcriptHtml +
      '</div>' +
      '</div>' +
      '</div>';

    readerContentEl.querySelectorAll('.jt-demo-chapter').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const targetTime = Number(btn.getAttribute('data-time')) || 0;
        setPlaybackTime(targetTime);
      });
    });

    readerContentEl.querySelectorAll('.jt-demo-dialogue-line').forEach(function (lineEl) {
      lineEl.addEventListener('click', function () {
        const targetTime = Number(lineEl.getAttribute('data-start')) || 0;
        setPlaybackTime(targetTime);
      });
    });
  }

  function renderRightPane() {
    if (currentView === 'listen') {
      renderListenLater();
      return;
    }

    const item = getSelectedItem();
    if (!item) return;

    updateToolbarControls();

    const paragraphsHtml = item.body
      .map(function (paragraph) {
        const safeText = escapeHtml(paragraph);
        if (item.highlighted && item.highlightPassage && paragraph.indexOf(item.highlightPassage) !== -1) {
          return (
            '<p class="jt-demo-reader-p"><mark class="jt-demo-mark">' +
            safeText +
            '</mark></p>'
          );
        }
        return '<p class="jt-demo-reader-p">' + safeText + '</p>';
      })
      .join('');

    const archivedBadge = item.archived
      ? ' &middot; <span class="jt-demo-archived-inline">Archived</span>'
      : '';

    readerContentEl.innerHTML =
      '<article class="jt-serif jt-demo-article" style="font-size: ' +
      readerFontSize +
      'px;">' +
      '<div class="jt-sans jt-demo-article-meta">' +
      escapeHtml(item.source) +
      ' &middot; ' +
      escapeHtml(item.readTime) +
      archivedBadge +
      '</div>' +
      '<h3 class="jt-demo-article-title">' +
      escapeHtml(item.title) +
      '</h3>' +
      paragraphsHtml +
      '</article>';
  }

  function setView(view) {
    currentView = view;
    const isReader = view === 'reader';
    viewReaderBtn.classList.toggle('is-active', isReader);
    viewListenBtn.classList.toggle('is-active', !isReader);
    viewReaderBtn.setAttribute('aria-selected', String(isReader));
    viewListenBtn.setAttribute('aria-selected', String(!isReader));
    readerControls.classList.toggle('is-hidden', !isReader);
    renderLibrary();
    renderRightPane();
  }

  function updateAudioBar() {
    const pct = (currentSeconds / podcastEpisode.duration) * 100;
    audioScrubber.value = String(currentSeconds);
    audioScrubber.style.setProperty('--jt-progress', pct.toFixed(1) + '%');
    audioTimeEl.textContent = formatTime(currentSeconds) + ' / ' + formatTime(podcastEpisode.duration);
  }

  function setPlaybackTime(seconds) {
    currentSeconds = Math.max(0, Math.min(podcastEpisode.duration, Math.floor(seconds)));
    updateAudioBar();
    if (currentView === 'listen') {
      renderListenLater();
    }
  }

  function setPlaying(nextPlaying) {
    isPlaying = nextPlaying;
    playIcon.classList.toggle('is-hidden', isPlaying);
    pauseIcon.classList.toggle('is-hidden', !isPlaying);
    audioPlayBtn.setAttribute('aria-label', isPlaying ? 'Pause Daily Digest' : 'Play Daily Digest');
    audioPlayBtn.setAttribute('aria-pressed', String(isPlaying));

    if (playbackTimer) {
      clearInterval(playbackTimer);
      playbackTimer = null;
    }

    if (isPlaying) {
      playbackTimer = setInterval(function () {
        if (currentSeconds >= podcastEpisode.duration) {
          setPlaybackTime(0);
        } else {
          setPlaybackTime(currentSeconds + 1);
        }
      }, 1000);
    }
  }

  filterTabs.forEach(function (tab) {
    tab.addEventListener('click', function () {
      activeFilter = tab.getAttribute('data-filter') || 'all';
      filterTabs.forEach(function (btn) {
        const isActive = btn === tab;
        btn.classList.toggle('is-active', isActive);
        btn.setAttribute('aria-selected', String(isActive));
      });
      renderLibrary();
    });
  });

  searchInputEl.addEventListener('input', renderLibrary);

  quickSaveForm.addEventListener('submit', function (event) {
    event.preventDefault();
    const rawValue = quickSaveInput.value.trim();
    if (!rawValue) return;

    const normalizedUrl = /^https?:\/\//i.test(rawValue) ? rawValue : 'https://' + rawValue;
    let host = 'saved-link.dev';
    let pathname = '';
    try {
      const parsed = new URL(normalizedUrl);
      host = parsed.hostname.replace(/^www\./, '');
      pathname = parsed.pathname.replace(/\/$/, '');
    } catch (_) {
      host = rawValue.slice(0, 40);
    }

    const isYouTube = /(^|\.)youtube\.com$|(^|\.)youtu\.be$/i.test(host);
    const newId = 'item-' + Date.now();
    const labelPath = pathname && pathname !== '/' ? pathname.slice(0, 36) : '';
    const title = isYouTube
      ? 'Saved YouTube Video' + (labelPath ? ' (' + labelPath + ')' : '')
      : 'Saved from ' + host + (labelPath ? ' \u2014 ' + labelPath : '');

    const firstParagraph = isYouTube
      ? '[00:00:05] Cached transcript preview for ' + normalizedUrl + '.'
      : 'Clean, readable copy extracted from ' + normalizedUrl + '.';

    const newItem = {
      id: newId,
      type: isYouTube ? 'youtube' : 'article',
      title: title,
      source: host,
      readTime: isYouTube ? '5 min transcript' : '3 min read',
      tags: ['quick-save'],
      highlighted: false,
      archived: false,
      body: [
        firstParagraph,
        isYouTube
          ? '[00:01:18] Stash resolves saved YouTube links through youtube-transcript-api and stores the transcript alongside your reading list.'
          : 'Stash strips away navigation chrome, popups, and trackers so you can read, highlight, or queue the article for Listen Later.'
      ],
      highlightPassage: firstParagraph
    };

    sampleItems.unshift(newItem);
    selectedId = newId;
    quickSaveInput.value = '';

    if (activeFilter !== 'all' && activeFilter !== newItem.type) {
      activeFilter = 'all';
      filterTabs.forEach(function (btn) {
        const isAll = btn.getAttribute('data-filter') === 'all';
        btn.classList.toggle('is-active', isAll);
        btn.setAttribute('aria-selected', String(isAll));
      });
    }

    setView('reader');
  });

  viewReaderBtn.addEventListener('click', function () {
    setView('reader');
  });

  viewListenBtn.addEventListener('click', function () {
    setView('listen');
  });

  fontIncBtn.addEventListener('click', function () {
    readerFontSize = Math.min(22, readerFontSize + 2);
    renderRightPane();
  });

  fontDecBtn.addEventListener('click', function () {
    readerFontSize = Math.max(14, readerFontSize - 2);
    renderRightPane();
  });

  highlightBtn.addEventListener('click', function () {
    const item = getSelectedItem();
    if (!item) return;
    item.highlighted = !item.highlighted;
    renderRightPane();
  });

  archiveBtn.addEventListener('click', function () {
    const item = getSelectedItem();
    if (!item) return;
    item.archived = !item.archived;
    renderLibrary();
    renderRightPane();
  });

  audioPlayBtn.addEventListener('click', function () {
    setPlaying(!isPlaying);
  });

  audioScrubber.addEventListener('input', function () {
    setPlaybackTime(Number(audioScrubber.value) || 0);
  });

  updateAudioBar();
  renderLibrary();
  renderRightPane();
})();
