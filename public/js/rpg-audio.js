/**
 * 《深淵界域：聖遺物戰記》Web Audio API 程序化 RPG 音樂與音效引擎
 * - 支援多主題 RPG 背景音樂（酒館聖殿 / 深淵交鋒 / 首領決戰 / 自動情境切換）
 * - 支援全戰鬥與交易事件自動音效（選牌、抽牌、斬擊、魔法、護盾、治療、金幣、異常狀態）
 * - 提供右下角懸浮混音控制台，獨立調整音樂與音效開關及音量（localStorage 記憶）
 */
(function () {
  const STORAGE_KEY = 'abyss_rpg_audio_settings_v1';

  const defaultSettings = {
    bgmEnabled: true,
    bgmVolume: 0.35,
    sfxEnabled: true,
    sfxVolume: 0.65,
    bgmMode: 'AUTO' // 'AUTO' | 'LOBBY' | 'BATTLE' | 'BOSS'
  };

  let settings = { ...defaultSettings };
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
    settings = { ...defaultSettings, ...saved };
  } catch (e) {}

  function saveSettings() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    } catch (e) {}
  }

  let ctx = null;
  let bgmMasterGain = null;
  let sfxMasterGain = null;
  let delayNode = null;
  let delayFeedback = null;
  let isUnlocked = false;

  let currentTheme = 'LOBBY';
  let stepIndex = 0;
  let schedulerTimer = null;
  let lastSfxTime = {};

  function initAudioContext() {
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return false;
      ctx = new AudioCtx();

      bgmMasterGain = ctx.createGain();
      sfxMasterGain = ctx.createGain();

      // 空間迴響（讓豎琴與魔法音效更有 RPG 殿堂氛圍）
      delayNode = ctx.createDelay(1.0);
      delayNode.delayTime.value = 0.28;
      delayFeedback = ctx.createGain();
      delayFeedback.gain.value = 0.25;
      const delayFilter = ctx.createBiquadFilter();
      delayFilter.type = 'lowpass';
      delayFilter.frequency.value = 1800;

      delayNode.connect(delayFilter);
      delayFilter.connect(delayFeedback);
      delayFeedback.connect(delayNode);
      delayFilter.connect(bgmMasterGain);

      bgmMasterGain.connect(ctx.destination);
      sfxMasterGain.connect(ctx.destination);
      applyVolumes();
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    isUnlocked = true;
    startBgmLoop();
    return true;
  }

  function applyVolumes() {
    if (!ctx || !bgmMasterGain || !sfxMasterGain) return;
    const now = ctx.currentTime;
    bgmMasterGain.gain.setTargetAtTime(settings.bgmEnabled ? settings.bgmVolume * 0.45 : 0, now, 0.05);
    sfxMasterGain.gain.setTargetAtTime(settings.sfxEnabled ? settings.sfxVolume * 0.85 : 0, now, 0.03);
  }

  // ==================== 音符頻率表 ====================
  const N = {
    C2: 65.41, D2: 73.42, E2: 82.41, F2: 87.31, G2: 98.00, A2: 110.00, Bb2: 116.54, B2: 123.47,
    C3: 130.81, D3: 146.83, E3: 164.81, F3: 174.61, G3: 196.00, A3: 220.00, Bb3: 233.08, B3: 246.94,
    C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, Fs4: 369.99, G4: 392.00, Gs4: 415.30, A4: 440.00, Bb4: 466.16, B4: 493.88,
    C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, Fs5: 739.99, G5: 783.99, A5: 880.00, B5: 987.77,
    C6: 1046.50, E6: 1318.51
  };

  // ==================== 三大 RPG 樂曲編曲資料 ====================
  const THEMES = {
    LOBBY: {
      name: '酒館與聖殿',
      stepMs: 280,
      lead: [
        N.A4, N.C5, N.E5, N.G5,  N.E5, N.C5, N.D5, N.B4,
        N.G4, N.B4, N.D5, N.F5,  N.E5, N.D5, N.C5, N.B4,
        N.A4, N.E5, N.A5, N.G5,  N.F5, N.E5, N.D5, N.C5,
        N.B4, N.D5, N.G5, N.E5,  N.C5, N.B4, N.A4, 0
      ],
      bass: [
        N.A2, 0, N.E3, 0,  N.A2, 0, N.G2, 0,
        N.G2, 0, N.D3, 0,  N.C3, 0, N.G2, 0,
        N.F2, 0, N.C3, 0,  N.D2, 0, N.A2, 0,
        N.E2, 0, N.B2, 0,  N.A2, 0, N.E2, 0
      ],
      waveLead: 'triangle',
      waveBass: 'sine'
    },
    BATTLE: {
      name: '深淵交鋒',
      stepMs: 195,
      lead: [
        N.D4, N.D4, N.A4, N.F4,  N.G4, N.A4, N.Bb4, N.A4,
        N.G4, N.F4, N.E4, N.F4,  N.D4, 0, N.A3, N.D4,
        N.F4, N.F4, N.C5, N.A4,  N.Bb4, N.C5, N.D5, N.C5,
        N.Bb4, N.A4, N.G4, N.E4, N.F4, N.G4, N.A4, 0
      ],
      bass: [
        N.D2, N.D3, N.D2, N.D3,  N.Bb2, N.Bb2, N.A2, N.A2,
        N.G2, N.G3, N.A2, N.A3,  N.D2, N.A2, N.D3, N.A2,
        N.F2, N.F3, N.F2, N.F3,  N.Bb2, N.Bb2, N.C3, N.C3,
        N.G2, N.G3, N.A2, N.A3,  N.D2, N.D3, N.D2, 0
      ],
      waveLead: 'sawtooth',
      waveBass: 'triangle'
    },
    BOSS: {
      name: '首領決戰',
      stepMs: 165,
      lead: [
        N.E4, N.F4, N.Gs4, N.A4,  N.B4, N.C5, N.B4, N.Gs4,
        N.A4, N.Gs4, N.F4, N.E4,  N.F4, N.E4, N.D4, N.E4,
        N.E5, N.D5, N.C5, N.B4,   N.C5, N.B4, N.A4, N.Gs4,
        N.A4, N.B4, N.C5, N.D5,   N.E5, 0, N.B4, N.E5
      ],
      bass: [
        N.E2, N.E2, N.E3, N.E2,  N.F2, N.F2, N.F3, N.F2,
        N.D2, N.D2, N.D3, N.D2,  N.E2, N.B2, N.E3, N.B2,
        N.C2, N.C3, N.C2, N.C3,  N.A2, N.A2, N.B2, N.B2,
        N.F2, N.F3, N.Gs2, N.Gs3, N.E2, N.E3, N.E2, N.E2
      ],
      waveLead: 'sawtooth',
      waveBass: 'sawtooth'
    }
  };

  function playSynthNote(freq, duration, waveType, gainVal, useDelay = true) {
    if (!ctx || !freq || !settings.bgmEnabled) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const env = ctx.createGain();

    osc.type = waveType;
    osc.frequency.setValueAtTime(freq, now);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(waveType === 'sawtooth' ? 1400 : 2400, now);
    filter.frequency.exponentialRampToValueAtTime(520, now + duration);

    env.gain.setValueAtTime(0.001, now);
    env.gain.linearRampToValueAtTime(gainVal, now + 0.02);
    env.gain.exponentialRampToValueAtTime(0.0008, now + duration);

    osc.connect(filter);
    filter.connect(env);
    env.connect(bgmMasterGain);
    if (useDelay && delayNode) {
      env.connect(delayNode);
    }

    osc.start(now);
    osc.stop(now + duration + 0.03);
  }

  function detectAutoTheme() {
    if (settings.bgmMode !== 'AUTO') return settings.bgmMode;
    if (document.querySelector('.boss-badge, #bossArea, [data-mode="BOSS"]')) return 'BOSS';
    if (document.querySelector('.hand-card, .relic-card')) return 'BATTLE';
    return 'LOBBY';
  }

  function startBgmLoop() {
    if (schedulerTimer) return;
    const tick = () => {
      const targetTheme = detectAutoTheme();
      if (targetTheme !== currentTheme) {
        currentTheme = targetTheme;
        stepIndex = 0;
        updateBadgeText();
      }
      const themeObj = THEMES[currentTheme] || THEMES.LOBBY;
      if (ctx && ctx.state === 'running' && settings.bgmEnabled) {
        const idx = stepIndex % themeObj.lead.length;
        const leadNote = themeObj.lead[idx];
        const bassNote = themeObj.bass[idx];
        const durSec = (themeObj.stepMs / 1000) * 1.15;

        if (leadNote) playSynthNote(leadNote, durSec, themeObj.waveLead, 0.22, true);
        if (bassNote) playSynthNote(bassNote, durSec * 1.2, themeObj.waveBass, 0.26, false);
        stepIndex++;
      }
      schedulerTimer = setTimeout(tick, themeObj.stepMs);
    };
    tick();
  }

  // ==================== 八大戰鬥與交易音效庫 ====================
  function createNoiseBuffer(durationSec) {
    const sampleRate = ctx.sampleRate;
    const length = Math.floor(sampleRate * durationSec);
    const buffer = ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  function playSfx(type) {
    if (!settings.sfxEnabled) return;
    if (!isUnlocked && !initAudioContext()) return;
    if (!ctx || ctx.state !== 'running') return;

    const nowMs = Date.now();
    if (lastSfxTime[type] && nowMs - lastSfxTime[type] < 110) return;
    lastSfxTime[type] = nowMs;

    const now = ctx.currentTime;

    if (type === 'click') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(720, now);
      osc.frequency.exponentialRampToValueAtTime(360, now + 0.055);
      gain.gain.setValueAtTime(0.25, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
      osc.connect(gain);
      gain.connect(sfxMasterGain);
      osc.start(now);
      osc.stop(now + 0.065);
      return;
    }

    if (type === 'draw') {
      const noise = ctx.createBufferSource();
      noise.buffer = createNoiseBuffer(0.14);
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(500, now);
      filter.frequency.exponentialRampToValueAtTime(2200, now + 0.13);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.28, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      noise.connect(filter);
      filter.connect(gain);
      gain.connect(sfxMasterGain);
      noise.start(now);
      return;
    }

    if (type === 'attack') {
      // 劍氣斬擊白噪音 + 低音重擊
      const noise = ctx.createBufferSource();
      noise.buffer = createNoiseBuffer(0.18);
      const filter = ctx.createBiquadFilter();
      filter.type = 'highpass';
      filter.frequency.setValueAtTime(900, now);
      filter.frequency.exponentialRampToValueAtTime(250, now + 0.17);
      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(0.35, now);
      nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
      noise.connect(filter);
      filter.connect(nGain);
      nGain.connect(sfxMasterGain);
      noise.start(now);

      const punch = ctx.createOscillator();
      const pGain = ctx.createGain();
      punch.type = 'sawtooth';
      punch.frequency.setValueAtTime(160, now);
      punch.frequency.exponentialRampToValueAtTime(42, now + 0.22);
      pGain.gain.setValueAtTime(0.45, now);
      pGain.gain.exponentialRampToValueAtTime(0.001, now + 0.23);
      punch.connect(pGain);
      pGain.connect(sfxMasterGain);
      punch.start(now);
      punch.stop(now + 0.24);
      return;
    }

    if (type === 'magic') {
      const notes = [N.C5, N.E5, N.G5, N.B5, N.D6];
      notes.forEach((freq, idx) => {
        const t = now + idx * 0.045;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.26, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
        osc.connect(gain);
        gain.connect(sfxMasterGain);
        osc.start(t);
        osc.stop(t + 0.29);
      });
      return;
    }

    if (type === 'shield') {
      [520, 785, 1140].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = i === 0 ? 'triangle' : 'sine';
        osc.frequency.setValueAtTime(freq, now);
        gain.gain.setValueAtTime(0.28 / (i + 1), now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
        osc.connect(gain);
        gain.connect(sfxMasterGain);
        osc.start(now);
        osc.stop(now + 0.33);
      });
      return;
    }

    if (type === 'heal') {
      [N.F4, N.A4, N.C5, N.E5, N.G5].forEach((freq, i) => {
        const t = now + i * 0.06;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.24, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
        osc.connect(gain);
        gain.connect(sfxMasterGain);
        osc.start(t);
        osc.stop(t + 0.36);
      });
      return;
    }

    if (type === 'coin') {
      [N.B5, N.E6].forEach((freq, i) => {
        const t = now + i * 0.075;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.32, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + (i === 0 ? 0.09 : 0.28));
        osc.connect(gain);
        gain.connect(sfxMasterGain);
        osc.start(t);
        osc.stop(t + 0.3);
      });
      return;
    }

    if (type === 'debuff') {
      [N.Eb4 || 311.13, N.A3].forEach((freq, i) => {
        const t = now + i * 0.11;
        const osc = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        const gain = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq, t);
        filter.type = 'lowpass';
        filter.frequency.value = 850;
        gain.gain.setValueAtTime(0.25, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(sfxMasterGain);
        osc.start(t);
        osc.stop(t + 0.23);
      });
    }
  }

  window.RPGAudio = {
    playSfx,
    unlock: initAudioContext,
    getSettings: () => ({ ...settings })
  };

  // ==================== 自動綁定遊戲互動與戰鬥日誌音效 ====================
  function bindGameAudioHooks() {
    // 任意點擊首次解鎖 Web Audio 並播放按鈕/卡牌音效
    document.addEventListener('pointerdown', (e) => {
      if (!isUnlocked) initAudioContext();
      const target = e.target;
      if (!target) return;
      const btn = target.closest('button, .relic-card, .hand-card, .codex-item');
      if (!btn) return;
      if (btn.closest('#rpg-audio-widget')) return;

      const txt = (btn.textContent || '').trim();
      if (txt.includes('抽牌') || txt.includes('抽卡')) {
        playSfx('draw');
      } else if (txt.includes('攻擊') || txt.includes('出牌') || txt.includes('斬')) {
        playSfx('attack');
      } else if (txt.includes('防禦') || txt.includes('格擋') || txt.includes('盾')) {
        playSfx('shield');
      } else if (txt.includes('買') || txt.includes('賣') || txt.includes('金幣') || txt.includes('商店')) {
        playSfx('coin');
      } else {
        playSfx('click');
      }
    }, true);

    // 監聽戰鬥日誌新增文字自動播放對應 RPG 音效
    const observer = new MutationObserver((mutations) => {
      for (const m of mutations) {
        for (const node of m.addedNodes) {
          if (node.nodeType !== 1) continue;
          const text = node.textContent || '';
          if (!text || text.length > 260) continue;
          if (node.closest && node.closest('#rpg-audio-widget')) continue;

          if (text.includes('財迷') || text.includes('陷入【') || text.includes('災厄') || text.includes('劇毒')) {
            playSfx('debuff');
          } else if (text.includes('反彈') || text.includes('格擋') || text.includes('閃避') || text.includes('免疫')) {
            playSfx('shield');
          } else if (text.includes('火傷') || text.includes('冰傷') || text.includes('雷傷') || text.includes('毒傷') || text.includes('魔法')) {
            playSfx('magic');
          } else if (text.includes('造成') || text.includes('暴擊') || text.includes('斬殺') || text.includes('直接扣血')) {
            playSfx('attack');
          } else if (text.includes('回復') || text.includes('淨化') || text.includes('升級') || text.includes('祝福')) {
            playSfx('heal');
          } else if (text.includes('金幣') || text.includes('販賣') || text.includes('收購') || text.includes('轉換')) {
            playSfx('coin');
          }
        }
      }
    });

    if (document.body) {
      const logTarget = document.querySelector('#battleLog, .battle-log, #logList, .log-box');
    if (logTarget) observer.observe(logTarget, { childList: true });
    }
  }

  // ==================== 懸浮 RPG 音樂與音效調整面板 UI ====================
  let badgeBtn = null;
  function updateBadgeText() {
    if (!badgeBtn) return;
    const themeLabel = THEMES[currentTheme] ? THEMES[currentTheme].name : '酒館與聖殿';
    const icon = (settings.bgmEnabled || settings.sfxEnabled) ? '🎵' : '🔇';
    badgeBtn.innerHTML = `${icon} 音效/音樂 <span style="opacity:0.8;font-size:11px;">(${themeLabel})</span>`;
  }

  function buildAudioMixerUI() {
    if (document.getElementById('rpg-audio-widget')) return;

    const style = document.createElement('style');
    style.textContent = `
      #rpg-audio-widget {
        position: fixed;
        right: 16px;
        bottom: 16px;
        z-index: 99999;
        font-family: "Microsoft JhengHei", sans-serif;
        user-select: none;
      }
      #rpg-audio-toggle-btn {
        background: linear-gradient(135deg, #241b12 0%, #3a2918 100%);
        color: #f6d37f;
        border: 1.5px solid #c89d47;
        border-radius: 999px;
        padding: 8px 15px;
        font-size: 13px;
        font-weight: bold;
        cursor: pointer;
        box-shadow: 0 4px 16px rgba(0, 0, 0, 0.65);
        transition: transform 0.15s ease, box-shadow 0.15s ease;
      }
      #rpg-audio-toggle-btn:hover {
        transform: translateY(-2px);
        box-shadow: 0 6px 20px rgba(246, 211, 127, 0.35);
      }
      #rpg-audio-panel {
        display: none;
        position: absolute;
        right: 0;
        bottom: 46px;
        width: 285px;
        background: rgba(20, 17, 26, 0.96);
        border: 1.5px solid #c89d47;
        border-radius: 14px;
        padding: 14px;
        color: #f3ede0;
        box-shadow: 0 12px 32px rgba(0, 0, 0, 0.85);
        
      }
      #rpg-audio-panel.open {
        display: block;
      }
      .rpg-audio-row {
        margin-bottom: 11px;
      }
      .rpg-audio-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        font-size: 13px;
        margin-bottom: 5px;
      }
      .rpg-mini-switch {
        background: #2f283d;
        color: #f6d37f;
        border: 1px solid #8a6c30;
        border-radius: 6px;
        padding: 2px 8px;
        font-size: 12px;
        cursor: pointer;
      }
      .rpg-mini-switch.off {
        color: #999;
        border-color: #555;
        background: #1c1a22;
      }
      .rpg-slider {
        width: 100%;
        accent-color: #e2b04a;
        cursor: pointer;
      }
      .rpg-select {
        width: 100%;
        background: #262033;
        color: #f6d37f;
        border: 1px solid #8a6c30;
        border-radius: 6px;
        padding: 5px 8px;
        font-size: 12px;
      }
      .rpg-sfx-test-grid {
        display: grid;
        grid-template-columns: repeat(3, 1fr);
        gap: 5px;
        margin-top: 6px;
      }
      .rpg-sfx-test-btn {
        background: #2a2338;
        color: #eae2d0;
        border: 1px solid #5c4928;
        border-radius: 6px;
        padding: 4px 2px;
        font-size: 11px;
        cursor: pointer;
      }
      .rpg-sfx-test-btn:hover {
        border-color: #f6d37f;
        color: #f6d37f;
      }
    `;
    document.head.appendChild(style);

    const widget = document.createElement('div');
    widget.id = 'rpg-audio-widget';
    widget.innerHTML = `
      <div id="rpg-audio-panel">
        <div style="font-weight:bold;color:#f6d37f;font-size:14px;margin-bottom:10px;border-bottom:1px solid rgba(200,157,71,0.3);padding-bottom:6px;display:flex;justify-content:space-between;align-items:center;">
          <span>🎼 RPG 音樂與音效控制台</span>
          <span id="rpg-audio-close" style="cursor:pointer;font-size:13px;color:#aaa;">✕</span>
        </div>

        <div class="rpg-audio-row">
          <div class="rpg-audio-header">
            <span>🎵 背景音樂 (BGM) <b id="rpg-bgm-val">${Math.round(settings.bgmVolume * 100)}%</b></span>
            <button id="rpg-bgm-mute" class="rpg-mini-switch ${settings.bgmEnabled ? '' : 'off'}">${settings.bgmEnabled ? '🔊 開啟' : '🔇 靜音'}</button>
          </div>
          <input id="rpg-bgm-slider" class="rpg-slider" type="range" min="0" max="100" value="${Math.round(settings.bgmVolume * 100)}">
        </div>

        <div class="rpg-audio-row">
          <div class="rpg-audio-header">
            <span>⚔️ 戰鬥音效 (SFX) <b id="rpg-sfx-val">${Math.round(settings.sfxVolume * 100)}%</b></span>
            <button id="rpg-sfx-mute" class="rpg-mini-switch ${settings.sfxEnabled ? '' : 'off'}">${settings.sfxEnabled ? '🔊 開啟' : '🔇 靜音'}</button>
          </div>
          <input id="rpg-sfx-slider" class="rpg-slider" type="range" min="0" max="100" value="${Math.round(settings.sfxVolume * 100)}">
        </div>

        <div class="rpg-audio-row">
          <div class="rpg-audio-header"><span>🎭 背景曲風模式</span></div>
          <select id="rpg-theme-select" class="rpg-select">
            <option value="AUTO" ${settings.bgmMode === 'AUTO' ? 'selected' : ''}>✨ 自動依戰況切換曲目</option>
            <option value="LOBBY" ${settings.bgmMode === 'LOBBY' ? 'selected' : ''}>🏰 酒館與聖殿（奇幻豎琴）</option>
            <option value="BATTLE" ${settings.bgmMode === 'BATTLE' ? 'selected' : ''}>⚔️ 深淵交鋒（史詩戰鬥）</option>
            <option value="BOSS" ${settings.bgmMode === 'BOSS' ? 'selected' : ''}>🔥 首領決戰（終極神兵）</option>
          </select>
        </div>

        <div class="rpg-audio-row" style="margin-bottom:0;">
          <div style="font-size:12px;color:#cbb994;">🎧 音效即時試聽：</div>
          <div class="rpg-sfx-test-grid">
            <button class="rpg-sfx-test-btn" data-sfx="attack">🗡️ 斬擊</button>
            <button class="rpg-sfx-test-btn" data-sfx="magic">✨ 魔法</button>
            <button class="rpg-sfx-test-btn" data-sfx="shield">🛡️ 格擋</button>
            <button class="rpg-sfx-test-btn" data-sfx="heal">💚 治療</button>
            <button class="rpg-sfx-test-btn" data-sfx="coin">💰 金幣</button>
            <button class="rpg-sfx-test-btn" data-sfx="debuff">💸 異常</button>
          </div>
        </div>
      </div>
      <button id="rpg-audio-toggle-btn"></button>
    `;
    document.body.appendChild(widget);

    badgeBtn = document.getElementById('rpg-audio-toggle-btn');
    const panel = document.getElementById('rpg-audio-panel');
    const closeBtn = document.getElementById('rpg-audio-close');
    const bgmMute = document.getElementById('rpg-bgm-mute');
    const bgmSlider = document.getElementById('rpg-bgm-slider');
    const bgmVal = document.getElementById('rpg-bgm-val');
    const sfxMute = document.getElementById('rpg-sfx-mute');
    const sfxSlider = document.getElementById('rpg-sfx-slider');
    const sfxVal = document.getElementById('rpg-sfx-val');
    const themeSel = document.getElementById('rpg-theme-select');

    updateBadgeText();

    badgeBtn.addEventListener('click', () => {
      initAudioContext();
      panel.classList.toggle('open');
    });

    closeBtn.addEventListener('click', () => {
      panel.classList.remove('open');
    });

    bgmMute.addEventListener('click', () => {
      initAudioContext();
      settings.bgmEnabled = !settings.bgmEnabled;
      bgmMute.textContent = settings.bgmEnabled ? '🔊 開啟' : '🔇 靜音';
      bgmMute.classList.toggle('off', !settings.bgmEnabled);
      applyVolumes();
      saveSettings();
      updateBadgeText();
    });

    bgmSlider.addEventListener('input', (e) => {
      initAudioContext();
      const v = Number(e.target.value);
      settings.bgmVolume = v / 100;
      bgmVal.textContent = `${v}%`;
      if (v > 0 && !settings.bgmEnabled) {
        settings.bgmEnabled = true;
        bgmMute.textContent = '🔊 開啟';
        bgmMute.classList.remove('off');
      }
      applyVolumes();
      saveSettings();
      updateBadgeText();
    });

    sfxMute.addEventListener('click', () => {
      initAudioContext();
      settings.sfxEnabled = !settings.sfxEnabled;
      sfxMute.textContent = settings.sfxEnabled ? '🔊 開啟' : '🔇 靜音';
      sfxMute.classList.toggle('off', !settings.sfxEnabled);
      applyVolumes();
      saveSettings();
      updateBadgeText();
      if (settings.sfxEnabled) playSfx('click');
    });

    sfxSlider.addEventListener('input', (e) => {
      initAudioContext();
      const v = Number(e.target.value);
      settings.sfxVolume = v / 100;
      sfxVal.textContent = `${v}%`;
      if (v > 0 && !settings.sfxEnabled) {
        settings.sfxEnabled = true;
        sfxMute.textContent = '🔊 開啟';
        sfxMute.classList.remove('off');
      }
      applyVolumes();
      saveSettings();
      updateBadgeText();
    });

    themeSel.addEventListener('change', (e) => {
      initAudioContext();
      settings.bgmMode = e.target.value;
      stepIndex = 0;
      saveSettings();
      updateBadgeText();
    });

    widget.querySelectorAll('.rpg-sfx-test-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        initAudioContext();
        playSfx(btn.dataset.sfx);
      });
    });
  }

  window.addEventListener('DOMContentLoaded', () => {
    buildAudioMixerUI();
    bindGameAudioHooks();
  });
})();

