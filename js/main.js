// UI Controller & Entry Point for Pickleball Fever 3D (Redesigned Athlete Archetype Cards + Skill Picker)
import { PLAYSTYLES, SKILLS, ARMOR_COLORS, PADDLE_COLORS, I18N, formatKeyCode, getCharacter } from './config.js';
import { getPortraitFallbackSVG, getPortraitDataUrl, renderAllRobotPortraits, renderCustomRobotPortrait, renderModelViews, createMotionStage } from './portraits.js';
import { bindTouch } from './touch.js';
import { sound } from './audio.js';
import { PickleballGame } from './game.js';

const $ = (id) => document.getElementById(id);

const KEYBIND_ACTIONS = [
  { key: 'moveUp', i18n: 'kbMoveUp' },
  { key: 'moveDown', i18n: 'kbMoveDown' },
  { key: 'moveLeft', i18n: 'kbMoveLeft' },
  { key: 'moveRight', i18n: 'kbMoveRight' },
  { key: 'drive', i18n: 'kbDrive' },
  { key: 'smash', i18n: 'kbSmash' },
  { key: 'spin', i18n: 'kbSpin' },
  { key: 'dink', i18n: 'kbDink' },
  { key: 'lob', i18n: 'kbLob' },
  { key: 'skill', i18n: 'kbSkill' },
];

class GameUI {
  constructor() {
    this.lang = 'zh';
    this.calloutTimer = null;
    this.capturingAction = null;
    try {
      const saved = localStorage.getItem('pf3d_hints_v1');
      this.hintsEnabled = saved === null ? true : saved === '1';
    } catch {
      this.hintsEnabled = true;
    }
  }

  isKeybindModalOpen() {
    const km = $('keybinds-modal');
    const rm = $('rules-modal');
    return Boolean($('suit-gallery').open || (km && !km.classList.contains('hidden')) || (rm && !rm.classList.contains('hidden')));
  }

  bindGame(game) {
    this.game = game;
    this._bindMenuControls();
    this._bindGallery();
    this._bindKeybindControls();
    this._bindOnlineControls();
    this.refreshLanguage('zh');
    this._applyHintsState();

    this.resetTouch = bindTouch(game);
    for (const btn of document.querySelectorAll('#home button')) btn.disabled = false;
    $('quick-play').onclick = () => $('btn-start-ai').click();
    $('home-online').onclick = () => $('btn-open-online').click();
    $('home-help').onclick = () => $('rules-btn').click();
    $('home-setup').onclick = () => {
      $('home').classList.add('hidden');
      $('setup-panel').classList.remove('hidden');
      $('setup-panel').scrollTop = 0;
      this._loadPortraits();
    };
    $('back-home').onclick = () => this._showHome();

    const params = new URLSearchParams(window.location.search);
    const inviteCode = params.get('room');
    if (inviteCode) {
      $('online-modal').classList.remove('hidden');
      $('join-code-input').value = inviteCode.toUpperCase();
    }
  }

  _bindGallery() {
    const gallery = $('suit-gallery');
    const art = $('suit-art');
    const views = $('suit-views');
    const motion = $('suit-motion');
    let stage, current;
    const show = (tab) => {
      if (tab === 'motion' && stage) return;
      art.hidden = tab !== 'art';
      views.hidden = tab !== 'model';
      motion.hidden = tab !== 'motion';
      for(const id of ['art','model','motion']) $('show-' + id).setAttribute('aria-pressed',String(tab===id));
      stage?.dispose();
      stage = null;
      if (tab === 'motion') {
        $('stage-paddle').textContent = current.paddleLabel[this.lang];
        stage = createMotionStage(current, $('stage-frame'), $('stage-actions'), this.t('previewActions'), this.t('previewError'));
      }
    };
    $('show-art').onclick = () => show('art');
    $('show-model').onclick = () => show('model');
    $('show-motion').onclick = () => show('motion');
    $('close-gallery').onclick = () => gallery.close();
    gallery.onclose = () => {
      stage?.dispose();
      stage = null;
      views.replaceChildren();
    };
    $('view-suit').onclick = () => openGallery('model');
    $('view-motion').onclick = () => openGallery('motion');
    const openGallery = async (tab) => {
      const cfg = this.game.config;
      const c = getCharacter(cfg.charId, cfg.skillId, cfg);
      current = c;
      $('suit-title').textContent = c.name[this.lang];
      art.alt = c.name[this.lang] + ' · ' + this.t('artwork');
      art.src = './assets/sheets/' + c.id + '.webp';
      const pending = document.createElement('p');
      pending.textContent = '3D …';
      views.replaceChildren(pending);
      show(tab);
      gallery.showModal();
      try {
        const images = await renderModelViews(c);
        if (!pending.isConnected) return;
        if (!images) {
          if (!views.hidden) show('art');
          return;
        }
        views.replaceChildren(...images.map((url, i) => {
          const figure = document.createElement('figure');
          const img = new Image();
          img.src = url;
          img.alt = c.name[this.lang];
          const caption = document.createElement('figcaption');
          caption.textContent = this.t('views')[i];
          figure.append(img, caption);
          return figure;
        }));
      } catch (err) {
        console.warn('Model preview unavailable', err);
        if (pending.isConnected && !views.hidden) show('art');
      } finally {
        if (pending.isConnected) pending.textContent = this.t('previewError');
      }
    };
  }

  _loadPortraits() {
    if (this.portraitsStarted) return;
    this.portraitsStarted = true;
    renderAllRobotPortraits((charId, dataUrl) => {
      if (charId === this.game.config.charId && (this.game.config.armorColorId || this.game.config.helmetId || this.game.config.pattern)) return;
      const slot = document.querySelector(`.hero-portrait-stage[data-char-id="${charId}"]`);
      if (slot) {
        slot.innerHTML = `<img src="${dataUrl}" alt="${charId}" class="portrait-3d-img loaded" />`;
      }
    });
  }

  _showHome() {
    $('home').classList.remove('hidden');
    $('setup-panel').classList.add('hidden');
    this._updateSummary();
  }

  _updateSummary() {
    const cfg = this.game.config;
    $('match-summary').textContent = [
      this.t(cfg.mode === 'classic' ? 'modeClassic' : 'modeFever'),
      cfg.format.toUpperCase(), this.t(cfg.difficulty), cfg.winScore + (this.lang === 'zh' ? ' 分' : ' pts')
    ].join('  ·  ');
  }

  t(key) {
    return (I18N[this.lang] && I18N[this.lang][key]) || I18N.en[key] || key;
  }

  refreshLanguage(lang) {
    this.lang = lang;
    document.documentElement.lang = lang === 'zh' ? 'zh-Hant' : 'en';
    this._updateSummary();
    document.querySelectorAll('[data-i18n]').forEach((el) => {
      const key = el.getAttribute('data-i18n');
      el.textContent = this.t(key);
    });
    $('join-code-input').placeholder = this.t('roomCodePlaceholder');
    $('lang-btn').textContent = lang === 'zh' ? '🌐 English' : '🌐 繁體中文';
    $('sfx-btn').textContent = sound.enabled ? this.t('soundOn') : this.t('soundOff');
    if ($('hints-btn')) $('hints-btn').textContent = this.hintsEnabled ? this.t('hintsOn') : this.t('hintsOff');
    if ($('keys-btn')) $('keys-btn').textContent = this.t('keybindsBtn');
    if ($('rules-btn')) $('rules-btn').textContent = this.t('rulesBtn');
    if ($('settings-menu-btn')) $('settings-menu-btn').textContent = this.t('settingsBtn');
    this._renderCharacterCards();
    this._renderCustomStrip();
    this._renderSkillPicker();
    this.refreshKeybindLabels();
    if (this.game?.net?.connected && !$('online-modal').classList.contains('hidden')) {
      this._renderRoster(this.game.net.roster, this.game.net.roomCode, this.game.net.format);
    }
    if (this.game && !$('hud').classList.contains('hidden')) {
      this.showHUD(this.game.config, this.game.players[this.game.localSlot]);
    }
  }

  _applyHintsState() {
    if ($('hints-btn')) $('hints-btn').textContent = this.hintsEnabled ? this.t('hintsOn') : this.t('hintsOff');
    document.body.classList.toggle('hints-muted', !this.hintsEnabled);
  }

  refreshKeybindLabels() {
    if (!this.game) return;
    const kb = this.game.keybinds;
    const moveLabel = `${formatKeyCode(kb.moveUp)}${formatKeyCode(kb.moveLeft)}${formatKeyCode(kb.moveDown)}${formatKeyCode(kb.moveRight)}`;
    const set = (id, txt) => {
      const el = $(id);
      if (el) el.textContent = txt;
    };
    const guide = $('guide-grid');
    guide.replaceChildren();
    for (const [title, body] of this.t('guideItems')) {
      const section = document.createElement('div');
      section.className = 'rule-box';
      const heading = document.createElement('h4');
      const desc = document.createElement('p');
      heading.textContent = title;
      desc.textContent = body.replace(/\{(drive|dink|skill)\}/g, (_, action) =>
        this.game.touch ? this.t(action === 'drive' ? 'hit' : 'key' + action) : formatKeyCode(kb[action]));
      section.append(heading, desc);
      guide.appendChild(section);
    }
    set('first-serve', this.game.touch ? this.t('touchHelp') :
      moveLabel + ' ' + this.t('keyboardHelp') + '  [' + formatKeyCode(kb.drive) + '] ' + this.t('ctrlDrive'));
    this.game.refreshServePrompt();
    // Menu footer keycaps
    set('menu-kb-move', moveLabel);
    set('menu-kb-drive', formatKeyCode(kb.drive));
    set('menu-kb-smash', formatKeyCode(kb.smash));
    set('menu-kb-spin', formatKeyCode(kb.spin));
    set('menu-kb-dink', formatKeyCode(kb.dink));
    set('menu-kb-lob', formatKeyCode(kb.lob));
    set('menu-kb-skill', formatKeyCode(kb.skill));
    // In-game HUD mini-keys
    set('hud-kb-move', moveLabel);
    set('hud-kb-drive', formatKeyCode(kb.drive));
    set('hud-kb-smash', formatKeyCode(kb.smash));
    set('hud-kb-spin', formatKeyCode(kb.spin));
    set('hud-kb-dink', formatKeyCode(kb.dink));
    set('hud-kb-lob', formatKeyCode(kb.lob));
    set('hud-kb-skill', formatKeyCode(kb.skill));
    this._renderKeybindsList();
  }

  _renderKeybindsList() {
    const list = $('keybinds-list');
    if (!list || !this.game) return;
    list.innerHTML = '';
    for (const item of KEYBIND_ACTIONS) {
      const row = document.createElement('div');
      row.className = 'kb-row';
      const isListening = this.capturingAction === item.key;
      row.innerHTML = `
        <span class="kb-action-lbl">${this.t(item.i18n)}</span>
        <button type="button" class="kb-bind-btn ${isListening ? 'listening' : ''}" data-kb-action="${item.key}">
          ${isListening ? this.t('pressAnyKey') : formatKeyCode(this.game.keybinds[item.key])}
        </button>
      `;
      row.querySelector('button').addEventListener('click', () => {
        this.capturingAction = item.key;
        this._renderKeybindsList();
      });
      list.appendChild(row);
    }
  }

  _bindKeybindControls() {
    const drop = $('settings-dropdown');
    $('settings-menu-btn')?.addEventListener('click', (e) => {
      e.stopPropagation();
      drop?.classList.toggle('hidden');
      if (!drop.classList.contains('hidden')) {
        this.game.clearInput();
        if (!this.game.config.isOnline && ['serve', 'rally'].includes(this.game.state.phase)) this.game.togglePause();
      }
    });
    document.addEventListener('click', (e) => {
      if (drop && !drop.classList.contains('hidden') && !e.target.closest('.global-tools')) {
        drop.classList.add('hidden');
      }
    });

    $('rules-btn')?.addEventListener('click', () => {
      drop?.classList.add('hidden');
      $('rules-modal')?.classList.remove('hidden');
    });
    const closeRules = () => $('rules-modal')?.classList.add('hidden');
    $('btn-close-rules')?.addEventListener('click', closeRules);
    $('btn-done-rules')?.addEventListener('click', closeRules);

    $('keys-btn')?.addEventListener('click', () => {
      drop?.classList.add('hidden');
      this.capturingAction = null;
      this._renderKeybindsList();
      $('keybinds-modal').classList.remove('hidden');
    });

    const closeModal = () => {
      this.capturingAction = null;
      $('keybinds-modal').classList.add('hidden');
    };
    $('btn-close-keys')?.addEventListener('click', closeModal);
    $('btn-done-keys')?.addEventListener('click', closeModal);
    $('btn-reset-keys')?.addEventListener('click', () => {
      this.capturingAction = null;
      this.game.resetKeybinds();
    });

    window.addEventListener('keydown', (e) => {
      if ($('suit-gallery').open) return;
      if (e.code === 'Escape' && !this.capturingAction) {
        if (!drop.classList.contains('hidden')) drop.classList.add('hidden');
        else if (!$('rules-modal').classList.contains('hidden')) closeRules();
        else if (!$('keybinds-modal').classList.contains('hidden')) closeModal();
        else if (!$('online-modal').classList.contains('hidden')) $('btn-close-online').click();
        else if (!$('menu-overlay').classList.contains('hidden') && !$('setup-panel').classList.contains('hidden')) this._showHome();
        else return;
        e.stopImmediatePropagation();
        return;
      }
      if (!this.capturingAction) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      if (e.code === 'Escape') {
        this.capturingAction = null;
        this._renderKeybindsList();
        return;
      }
      this.game.setKeybind(this.capturingAction, e.code);
      this.capturingAction = null;
      this._renderKeybindsList();
    }, true);
  }

  _renderCustomStrip() {
    const psRow = $('custom-playstyle-row');
    const armRow = $('custom-armor-row');
    const padRow = $('custom-paddle-row');
    if (!psRow || !armRow || !padRow || !this.game) return;

    // 1. Free Playstyle Archetype Picker (independent of robot chassis!)
    psRow.innerHTML = '';
    for (const ps of PLAYSTYLES) {
      const active = (this.game.config.playstyleId || this.game.config.charId) === ps.id;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `custom-pill ${active ? 'active' : ''}`;
      btn.textContent = ps.badge[this.lang];
      btn.addEventListener('click', () => {
        this.game.config.playstyleId = ps.id;
        this._renderCustomStrip();
        this._renderCharacterCards();
      });
      psRow.appendChild(btn);
    }

    const cfg = this.game.config;
    const activeChar = getCharacter(cfg.charId, cfg.skillId, cfg);
    const choose = (key, value) => {
      cfg[key] = value;
      this._renderCustomStrip();
      this._renderCharacterCards();
    };
    const gear = (row, key, current, values) => {
      row.replaceChildren(...values.map(([value, label]) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'custom-pill' + (current === value ? ' active' : '');
        btn.setAttribute('aria-pressed', String(current === value));
        btn.textContent = label;
        btn.dataset.gear = value;
        btn.onclick = () => choose(key, value);
        return btn;
      }));
    };
    gear($('pattern-row'), 'pattern', activeChar.pattern,
      ['plain','sprint','check'].map((key,i) => [key, this.t('patterns')[i]]));
    gear($('helmet-row'), 'helmetId', activeChar.helmetId, PLAYSTYLES.map(c => [c.id, c.name.en]));
    gear($('shape-row'), 'paddleId', activeChar.paddleShape,
      PLAYSTYLES.map((c, i) => [c.paddleShape, this.t('paddleTypes')[i]]));
    armRow.innerHTML = '';
    for (const ac of ARMOR_COLORS) {
      const isSelected = this.game.config.armorColorId
        ? this.game.config.armorColorId === ac.id
        : activeChar.armorTint === ac.armorTint;
      const sw = document.createElement('button');
      sw.type = 'button';
      sw.className = `color-swatch ${isSelected ? 'selected' : ''}`;
      sw.style.setProperty('--sw', ac.swatch);
      sw.title = ac.name[this.lang];
      sw.setAttribute('aria-pressed', String(isSelected));
      sw.onclick = () => choose('armorColorId', ac.id);
      armRow.appendChild(sw);
    }

    // 3. Free Paddle Neon Edge Color Swatches!
    padRow.innerHTML = '';
    for (const pc of PADDLE_COLORS) {
      const isSelected = this.game.config.paddleColorId
        ? this.game.config.paddleColorId === pc.id
        : (activeChar.paddleAccentHex ?? activeChar.accent) === pc.hex;
      const sw = document.createElement('button');
      sw.type = 'button';
      sw.className = `color-swatch ${isSelected ? 'selected' : ''}`;
      sw.style.setProperty('--sw', pc.swatch);
      sw.title = pc.name[this.lang];
      sw.setAttribute('aria-pressed', String(isSelected));
      sw.onclick = () => choose('paddleColorId', pc.id);
      padRow.appendChild(sw);
    }
  }

  _renderCharacterCards() {
    const grid = $('char-grid');
    grid.innerHTML = '';
    for (const baseCh of PLAYSTYLES) {
      const selected = this.game.config.charId === baseCh.id;
      const ch = selected ? getCharacter(baseCh.id, this.game.config.skillId, this.game.config) : baseCh;
      const card = document.createElement('button');
      card.type = 'button';
      card.className = `char-card ${selected ? 'selected' : ''}`;
      card.style.setProperty('--char-color', ch.themeColor);
      card.style.setProperty('--char-accent', ch.themeSecondary);

      const statBar = (label, val) => `
        <div class="stat-row">
          <span class="stat-lbl">${label}</span>
          <div class="stat-track"><div class="stat-fill" style="width:${val}%"></div></div>
          <span class="stat-num">${val}</span>
        </div>
      `;

      const cachedUrl = getPortraitDataUrl(ch);
      const portraitInner = cachedUrl
        ? `<img src="${cachedUrl}" alt="${ch.id}" class="portrait-3d-img loaded" />`
        : getPortraitFallbackSVG(ch.id);

      const paddleDotStyle =
        selected && ch.paddleAccentHex
          ? `style="border-color:#${ch.paddleAccentHex.toString(16).padStart(6, '0')};color:#${ch.paddleAccentHex.toString(16).padStart(6, '0')}"`
          : '';

      card.innerHTML = `
        <div class="hero-stage-wrap">
          <span class="type-badge">${ch.badge[this.lang]}</span>
          <div class="hero-portrait-stage" data-char-id="${ch.id}">${portraitInner}</div>
          <div class="paddle-chip" ${paddleDotStyle}>🏓 ${ch.paddleLabel[this.lang]}</div>
        </div>
        <div class="char-body">
          <div class="char-name">${ch.name[this.lang]}</div>
          <div class="char-tagline">${ch.tagline[this.lang]}</div>
          <div class="stat-list">
            ${statBar(this.t('statPower'), ch.stats.power)}
            ${statBar(this.t('statSpin'), ch.stats.spin)}
            ${statBar(this.t('statSpeed'), ch.stats.speed)}
            ${statBar(this.t('statControl'), ch.stats.control)}
          </div>
        </div>
      `;
      if (selected && !cachedUrl && this.portraitsStarted) {
        const slot = card.querySelector('.hero-portrait-stage');
        renderCustomRobotPortrait(ch).then(url => {
          if (slot.isConnected && url) slot.innerHTML = `<img src="${url}" alt="${ch.id}" class="portrait-3d-img loaded" />`;
        });
      }
      card.addEventListener('click', () => {
        if (selected) return;
        this.game.config.charId = baseCh.id;
        this.game.config.playstyleId = baseCh.id;
        this.game.config.helmetId = null;
        this.game.config.pattern = null;
        this.game.config.paddleId = null;
        this.game.config.armorColorId = null;
        this.game.config.paddleColorId = null;
        this.game.config.skillId = baseCh.defaultSkill;
        this._renderCharacterCards();
        this._renderCustomStrip();
        this._renderSkillPicker();
      });
      grid.appendChild(card);
    }
  }

  _renderSkillPicker() {
    const row = $('skill-grid');
    const wrap = $('skill-section');
    if (!row || !wrap) return;
    wrap.classList.toggle('hidden', this.game.config.mode !== 'fever');
    row.innerHTML = '';
    for (const sk of SKILLS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `skill-chip ${this.game.config.skillId === sk.id ? 'selected' : ''}`;
      btn.style.setProperty('--sk-color', sk.color);
      btn.innerHTML = `
        <span class="sk-icon">${sk.icon}</span>
        <div class="sk-text">
          <div class="sk-name">${sk.name[this.lang]}</div>
          <div class="sk-desc">${sk.desc[this.lang]}</div>
        </div>
      `;
      btn.addEventListener('click', () => {
        this.game.config.skillId = sk.id;
        this._renderSkillPicker();
      });
      row.appendChild(btn);
    }
  }

  _bindMenuControls() {
    document.querySelectorAll('[data-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('[data-mode]').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        this.game.config.mode = btn.getAttribute('data-mode');
        this._renderSkillPicker();
      });
    });

    document.querySelectorAll('[data-format]').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('[data-format]').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        this.game.config.format = btn.getAttribute('data-format');
      });
    });

    // Apply the court when play starts.
    document.querySelectorAll('[data-court]').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('[data-court]').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        this.game.config.courtTheme = btn.dataset.court;
      });
    });

    document.querySelectorAll('[data-diff]').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('[data-diff]').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        this.game.config.difficulty = btn.getAttribute('data-diff');
      });
    });

    document.querySelectorAll('[data-score]').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('[data-score]').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        this.game.config.winScore = Number(btn.getAttribute('data-score'));
      });
    });

    $('btn-start-ai').addEventListener('click', () => {
      sound.init();
      this.game.config.isOnline = false;
      this.game.startMatch();
    });

    $('btn-open-online').addEventListener('click', () => {
      sound.init();
      $('online-modal').classList.remove('hidden');
      $('online-error').textContent = '';
    });

    $('btn-close-online').addEventListener('click', () => {
      this.game.net.disconnect();
      $('online-lobby-view').classList.add('hidden');
      $('online-entry-view').classList.remove('hidden');
      $('online-modal').classList.add('hidden');
      this._syncMenuOptions();
      this._updateSummary();
    });

    $('lang-btn').addEventListener('click', () => {
      this.game.setLang(this.lang === 'zh' ? 'en' : 'zh');
    });

    $('sfx-btn').addEventListener('click', () => {
      const on = sound.toggle();
      $('sfx-btn').textContent = on ? this.t('soundOn') : this.t('soundOff');
    });

    $('hints-btn')?.addEventListener('click', () => {
      this.hintsEnabled = !this.hintsEnabled;
      try {
        localStorage.setItem('pf3d_hints_v1', this.hintsEnabled ? '1' : '0');
      } catch {}
      this._applyHintsState();
      if (!this.hintsEnabled) {
        $('callout-banner').classList.add('hidden');
      }
    });

    $('btn-hud-menu').addEventListener('click', () => {
      this.game.returnToMenu();
    });

    $('btn-resume').addEventListener('click', () => {
      this.game.togglePause();
    });

    $('btn-pause-menu').addEventListener('click', () => {
      $('pause-overlay').classList.add('hidden');
      this.game.returnToMenu();
    });

    $('btn-play-again').addEventListener('click', () => {
      $('match-end-overlay').classList.add('hidden');
      if (this.game.config.isOnline && this.game.net.isHost) {
        this.game.config.format = this.game.net.format;
        this.game.localSlot = this.game.net.mySlot;
        this.game.net.broadcastStart({
          mode: this.game.config.mode,
          format: this.game.net.format,
          courtTheme: this.game.config.courtTheme,
          winScore: this.game.config.winScore,
          roster: this.game.net.roster,
        });
        this.game.startMatch(this.game.net.roster);
      } else {
        this.game.startMatch();
      }
    });

    $('btn-end-menu').addEventListener('click', () => {
      $('match-end-overlay').classList.add('hidden');
      this.game.returnToMenu();
    });
  }

  _syncMenuFormatUI(format) {
    document.querySelectorAll('#format-switch [data-format]').forEach((b) => {
      b.classList.toggle('active', b.dataset.format === format);
    });
  }

  _updateTeamLabels(localPlayer) {
    const blueLbl = $('label-blue-team');
    const redLbl = $('label-red-team');
    if (!blueLbl || !redLbl) return;
    if (localPlayer && localPlayer.team === 'red') {
      blueLbl.textContent = this.t('blueTeamRival');
      redLbl.textContent = this.t('redTeamYou');
    } else {
      blueLbl.textContent = this.t('blueTeam');
      redLbl.textContent = this.t('redTeam');
    }
  }

  _resetOnlineModalView() {
    $('online-lobby-view').classList.add('hidden');
    $('online-entry-view').classList.remove('hidden');
    $('guest-wait-note')?.classList.add('hidden');
    $('online-error').textContent = '';
  }

  _bindOnlineControls() {
    const net = this.game.net;
    net.onRosterChange = (roster, code, format) => {
      const activeFmt = format || net.format || this.game.config.format;
      this.game.config.format = activeFmt;
      this._syncMenuFormatUI(activeFmt);
      this._renderRoster(roster, code, activeFmt);
    };
    net.onError = (msg) => {
      $('online-error').textContent = this.t(msg) !== msg ? this.t(msg) : msg;
    };
    net.onStatus = () => {
      // Guest disconnected from host while in lobby or active match
      if (!net.isHost) {
        const msg = this.t('hostDisconnected');
        this._resetOnlineModalView();
        if (this.game.state.phase === 'menu') {
          $('online-modal').classList.remove('hidden');
          $('online-error').textContent = msg;
        } else {
          this.game.returnToMenu();
          $('online-modal').classList.remove('hidden');
          $('online-error').textContent = msg;
        }
      }
    };

    document.querySelectorAll('#lobby-format-switch [data-lobby-format]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (!net.isHost) return;
        const res = net.setLobbyFormat(btn.dataset.lobbyFormat);
        if (!res.ok) {
          $('online-error').textContent = this.t(res.reason);
        } else {
          $('online-error').textContent = '';
        }
      });
    });

    $('btn-switch-team')?.addEventListener('click', () => {
      $('online-error').textContent = '';
      net.requestSwitchTeam();
    });

    $('btn-leave-room')?.addEventListener('click', () => {
      net.disconnect();
      this._resetOnlineModalView();
    });

    $('btn-create-room').addEventListener('click', async () => {
      $('online-error').textContent = '';
      $('btn-create-room').disabled = true;
      try {
        const code = await net.createRoom({
          format: this.game.config.format,
          mode: this.game.config.mode,
          charId: this.game.config.charId,
          playstyleId: this.game.config.playstyleId,
          armorColorId: this.game.config.armorColorId,
          paddleColorId: this.game.config.paddleColorId,
          helmetId: this.game.config.helmetId,
          pattern: this.game.config.pattern,
          paddleId: this.game.config.paddleId,
          skillId: this.game.config.skillId,
          playerName: this.lang === 'zh' ? '房主 (P1)' : 'Host (P1)',
        });
        $('online-entry-view').classList.add('hidden');
        $('online-lobby-view').classList.remove('hidden');
        $('btn-start-online').classList.remove('hidden');
        $('guest-wait-note')?.classList.add('hidden');
        this._renderRoster(net.roster, code, net.format);
      } catch (e) {
        $('online-error').textContent = e.message || String(e);
      } finally {
        $('btn-create-room').disabled = false;
      }
    });

    $('btn-join-room').addEventListener('click', async () => {
      const code = $('join-code-input').value.trim().toUpperCase();
      if (!/^[A-Z0-9]{4}$/.test(code)) {
        $('online-error').textContent = this.t('roomCodePlaceholder');
        return;
      }
      $('online-error').textContent = '';
      $('btn-join-room').disabled = true;
      try {
        const joined = await net.joinRoom(code, {
          charId: this.game.config.charId,
          playstyleId: this.game.config.playstyleId,
          armorColorId: this.game.config.armorColorId,
          paddleColorId: this.game.config.paddleColorId,
          helmetId: this.game.config.helmetId,
          pattern: this.game.config.pattern,
          paddleId: this.game.config.paddleId,
          skillId: this.game.config.skillId,
          playerName: this.lang === 'zh' ? '好友玩家' : 'Friend',
        });
        this.game.config.format = joined.format;
        this.game.config.mode = joined.mode;
        this._syncMenuFormatUI(joined.format);
        $('online-entry-view').classList.add('hidden');
        $('online-lobby-view').classList.remove('hidden');
        $('btn-start-online').classList.add('hidden');
        $('guest-wait-note')?.classList.remove('hidden');
        this._renderRoster(joined.roster, net.roomCode, joined.format);
      } catch (e) {
        $('online-error').textContent = e.message || String(e);
      } finally {
        $('btn-join-room').disabled = false;
      }
    });

    $('btn-copy-invite').addEventListener('click', async () => {
      const url = `${window.location.origin}${window.location.pathname}?room=${net.roomCode}`;
      try {
        await navigator.clipboard.writeText(url);
        $('btn-copy-invite').textContent = this.t('copied');
        setTimeout(() => {
          $('btn-copy-invite').textContent = this.t('copyLink');
        }, 1600);
      } catch {
        window.prompt(this.t('copyLink'), url);
      }
    });

    $('btn-start-online').addEventListener('click', () => {
      if (!net.isHost) return;
      const matchCfg = {
        mode: this.game.config.mode,
        format: net.format,
        courtTheme: this.game.config.courtTheme,
        winScore: this.game.config.winScore,
        roster: net.roster,
      };
      this.game.config.format = net.format;
      this.game.config.isOnline = true;
      this.game.localSlot = net.mySlot;
      net.broadcastStart(matchCfg);
      $('online-modal').classList.add('hidden');
      this.game.startMatch(net.roster);
    });
  }

  _renderRoster(roster, code, format = null) {
    const net = this.game.net;
    const activeFormat = format || net.format || this.game.config.format;
    $('display-room-code').textContent = code;
    const maxSlots = activeFormat === '2v2' ? 4 : 2;

    // Sync in-lobby format toggle buttons (only Host may click)
    document.querySelectorAll('#lobby-format-switch [data-lobby-format]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.lobbyFormat === activeFormat);
      btn.disabled = !net.isHost;
    });

    const board = $('roster-list');
    board.innerHTML = '';

    const teams = [
      { key: 'blue', title: this.t('blueTeamCol'), slots: maxSlots === 4 ? [0, 2] : [0] },
      { key: 'red', title: this.t('redTeamCol'), slots: maxSlots === 4 ? [1, 3] : [1] },
    ];

    for (const team of teams) {
      const col = document.createElement('div');
      col.className = `team-col ${team.key}`;

      const head = document.createElement('div');
      head.className = 'team-col-head';
      head.textContent = team.title;
      col.appendChild(head);

      for (const s of team.slots) {
        const entry = roster.find((r) => r.slot === s);
        if (entry) {
          const isMe = entry.slot === net.mySlot;
          const charCfg = getCharacter(entry.charId, entry.skillId, entry);
          const armorSwatch = entry.armorColorId
            ? ARMOR_COLORS.find((a) => a.id === entry.armorColorId)?.swatch || charCfg.themeColor
            : charCfg.themeColor;

          const card = document.createElement('div');
          card.className = `slot-card occupied ${team.key}${isMe ? ' me' : ''}`;
          card.innerHTML = `
            <span class="slot-swatch" style="background:${armorSwatch};box-shadow:0 0 8px ${armorSwatch}"></span>
            <div class="slot-info">
              <div class="slot-name"></div>
              <div class="slot-meta">${charCfg.name[this.lang]} · ${charCfg.badge[this.lang]}</div>
            </div>
            <span class="badge">${entry.isHost ? this.t('hostBadge') : isMe ? this.t('youBadge') : 'ONLINE'}</span>
          `;
          card.querySelector('.slot-name').textContent = entry.name;
          col.appendChild(card);
        } else {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = `slot-card open ${team.key}`;
          btn.innerHTML = `
            <span class="slot-plus">＋</span>
            <div class="slot-info">
              <div class="slot-name muted">${this.t('aiFill')}</div>
              <div class="slot-meta">${this.t('clickToJoinSlot')}</div>
            </div>
          `;
          btn.addEventListener('click', () => {
            $('online-error').textContent = '';
            net.requestMoveSlot(s);
          });
          col.appendChild(btn);
        }
      }

      board.appendChild(col);
    }

    // Enable quick switch button only when opposing team has at least one open slot
    const switchBtn = $('btn-switch-team');
    if (switchBtn) {
      const oppSlots =
        net.mySlot % 2 === 0
          ? maxSlots === 4 ? [1, 3] : [1]
          : maxSlots === 4 ? [0, 2] : [0];
      const hasOppOpen = oppSlots.some((s) => !roster.some((r) => r.slot === s));
      switchBtn.disabled = !hasOppOpen;
    }
  }

  _syncMenuOptions() {
    for (const [attr, key] of Object.entries({ format: 'format', court: 'courtTheme', mode: 'mode', score: 'winScore' })) {
      document.querySelectorAll('[data-' + attr + ']').forEach(btn =>
        btn.classList.toggle('active', btn.dataset[attr] === String(this.game.config[key])));
    }
    this._renderSkillPicker();
  }

  showMenu() {
    $('touch-pad').classList.add('hidden');
    $('settings-dropdown').classList.add('hidden');
    $('callout-banner').classList.add('hidden');
    this._syncMenuOptions();
    this._showHome();
    $('menu-overlay').classList.remove('hidden');
    $('hud').classList.add('hidden');
    $('pause-overlay').classList.add('hidden');
    $('match-end-overlay').classList.add('hidden');
    $('online-modal').classList.add('hidden');
    this._resetOnlineModalView();
  }

  showHUD(config, localPlayer) {
    if (this.game.state.phase !== 'match_end') $('match-end-overlay').classList.add('hidden');
    if (this.game.state.phase === 'serve') $('callout-banner').classList.add('hidden');
    $('touch-pad').classList.toggle('hidden', !this.game.touch);
    document.querySelector('[data-action="skill"]').classList.toggle('hidden', config.mode !== 'fever');
    $('menu-overlay').classList.add('hidden');
    $('online-modal').classList.add('hidden');
    $('hud').classList.remove('hidden');

    this._updateTeamLabels(localPlayer);

    const modeBadge = $('hud-mode-badge');
    const styleBadge = localPlayer ? localPlayer.charConfig.badge[this.lang] : '';
    modeBadge.textContent = `${config.mode === 'fever' ? '⚡ ' + this.t('modeFever') : '🎾 ' + this.t('modeClassic')} · ${config.format.toUpperCase()} · ${styleBadge}`;
    modeBadge.className = `mode-badge ${config.mode}`;

    $('fever-panel').classList.toggle('hidden', config.mode !== 'fever');
    $('mini-key-skill')?.classList.toggle('hidden', config.mode !== 'fever');
    if (localPlayer) {
      $('fever-skill-label').textContent = `${localPlayer.charConfig.skill.icon} ${localPlayer.charConfig.skill.name[this.lang]}`;
    }
  }

  updateScore(blue, red, target, servingTeam = 'blue', serverNumber = null) {
    $('score-blue').textContent = blue;
    $('score-red').textContent = red;
    $('score-target').textContent = `/ ${target}`;

    $('serve-dot-blue')?.classList.toggle('hidden', servingTeam !== 'blue');
    $('serve-dot-red')?.classList.toggle('hidden', servingTeam !== 'red');

    const callEl = $('official-score-call');
    if (callEl) {
      const serverScore = servingTeam === 'blue' ? blue : red;
      const receiverScore = servingTeam === 'blue' ? red : blue;
      callEl.textContent =
        serverNumber !== null
          ? `${serverScore} - ${receiverScore} - ${serverNumber}`
          : `${serverScore} - ${receiverScore}`;
    }
  }

  updateFever(value, charConfig, overdriveTimer = 0) {
    const fill = $('fever-bar-fill');
    const panel = $('fever-panel');
    if (overdriveTimer > 0) {
      const ratio = Math.min(100, Math.max(0, Math.round((overdriveTimer / 7.5) * 100)));
      fill.style.width = `${ratio}%`;
      fill.style.background = 'linear-gradient(90deg, #facc15, #38bdf8)';
      $('fever-pct').textContent = `${overdriveTimer.toFixed(1)}s`;
      panel.classList.add('ready');
      $('fever-ready-hint').textContent = this.t('overdriveActive');
      return;
    }

    const pct = Math.min(100, Math.max(0, Math.round(value)));
    fill.style.width = `${pct}%`;
    fill.style.background = charConfig ? charConfig.skill.color : '#facc15';
    $('fever-pct').textContent = `${pct}%`;

    const ready = pct >= 100;
    panel.classList.toggle('ready', ready);
    $('fever-ready-hint').textContent = ready
      ? this.t('feverReady').replace('{skill}', this.game.touch ? this.t('keyskill') : formatKeyCode(this.game.keybinds.skill))
      : this.t('feverCharge');
  }

  setServePrompt(text) {
    const el = $('serve-prompt');
    el.textContent = text;
    el.classList.toggle('hidden', !text);
  }

  setKitchenWarning(show) {
    $('kitchen-warning').classList.toggle('hidden', !show);
  }

  setTwoBounceBadge(text) {
    const el = $('two-bounce-badge');
    if (text) {
      el.textContent = text;
      el.classList.remove('hidden');
    } else {
      el.classList.add('hidden');
    }
  }

  setRallyCounter(text) {
    const el = $('rally-counter');
    if (!el) return;
    if (text) {
      el.textContent = text;
      el.classList.remove('hidden');
    } else {
      el.classList.add('hidden');
    }
  }

  showCallout(text, color = '#facc15', isPointBanner = false) {
    // When Hints are OFF, silence all mid-rally shot/rule callouts; keep point results ultra-brief!
    if (!this.hintsEnabled && !isPointBanner) return;
    const el = $('callout-banner');
    el.textContent = text;
    el.style.borderColor = color;
    el.style.color = color;
    el.classList.remove('hidden');
    el.classList.remove('pop');
    void el.offsetWidth;
    el.classList.add('pop');
    clearTimeout(this.calloutTimer);
    this.calloutTimer = setTimeout(() => {
      el.classList.add('hidden');
    }, isPointBanner ? 1350 : 920);
  }

  setPaused(paused) {
    $('pause-overlay').classList.toggle('hidden', !paused);
  }

  showMatchEnd(didWin, blue, red) {
    $('match-end-title').textContent = didWin ? `🏆 ${this.t('victory')}` : `💥 ${this.t('defeat')}`;
    $('match-end-score').textContent = `${blue}  —  ${red}`;
    const playAgainBtn = $('btn-play-again');
    if (playAgainBtn) {
      const isOnlineGuest = this.game?.config?.isOnline && !this.game?.net?.isHost;
      playAgainBtn.classList.toggle('hidden', Boolean(isOnlineGuest));
    }
    $('match-end-overlay').classList.remove('hidden');
  }
}

const ui = new GameUI();
const game = new PickleballGame($('game-canvas'), ui);
ui.bindGame(game);
