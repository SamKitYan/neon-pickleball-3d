// Free Serverless P2P Online Multiplayer (1v1 & 2v2 Rooms via PeerJS WebRTC)
// Keyed by immutable peerId so free team/slot switching & live format toggle never break routing.

const ROOM_PREFIX = 'pkblfvr26-';

function randomRoomCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < 4; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

const EDGE_INPUT_KEYS = [
  'swingDrive',
  'swingSmash',
  'swingSpin',
  'swingDink',
  'swingLob',
  'triggerSkill',
  'releaseCharge',
];

export class OnlineNetwork {
  constructor() {
    this.peer = null;
    this.isHost = false;
    this.roomCode = '';
    this.myPeerId = 'local';
    this.mySlot = 0;
    this.format = '1v1';
    this.mode = 'fever';
    this.connected = false;

    // Host manages guest connections & inputs keyed by immutable peerId (conn.peer)
    this.connections = new Map();
    this.guestInputs = new Map();
    this.roster = []; // [{ slot, name, charId, playstyleId, armorColorId, paddleColorId, paddleId, helmetId, pattern, skillId, isHost, isHuman, peerId }]

    // Guest has single connection to host
    this.hostConn = null;

    // Callbacks
    this.onRosterChange = null;
    this.onMatchStart = null;
    this.onStateSnapshot = null;
    this.onGameEvent = null;
    this.onError = null;
    this.onStatus = null;
  }

  _ensurePeerJS() {
    if (typeof window.Peer === 'undefined') {
      throw new Error('PeerJS CDN failed to load. Check internet connection.');
    }
  }

  _maxSlots() {
    return this.format === '2v2' ? 4 : 2;
  }

  _syncMySlotFromRoster() {
    const mine = this.isHost
      ? this.roster.find((r) => r.isHost || r.peerId === 'local')
      : this.roster.find((r) => r.peerId === this.myPeerId);
    if (mine) {
      this.mySlot = mine.slot;
    }
  }

  _broadcastRoster() {
    this.roster.sort((a, b) => a.slot - b.slot);
    this._syncMySlotFromRoster();
    this._broadcast({
      type: 'roster',
      roster: this.roster,
      format: this.format,
      mode: this.mode,
    });
    this.onRosterChange?.(this.roster, this.roomCode, this.format);
  }

  _findFirstFreeSlot(preferredSlots = null) {
    const maxSlots = this._maxSlots();
    const used = new Set(this.roster.map((r) => r.slot));
    if (preferredSlots) {
      for (const s of preferredSlots) {
        if (s >= 0 && s < maxSlots && !used.has(s)) return s;
      }
    }
    for (let s = 0; s < maxSlots; s++) {
      if (!used.has(s)) return s;
    }
    return -1;
  }

  _movePeerToSlot(peerId, targetSlot) {
    if (!this.isHost) return false;
    const maxSlots = this._maxSlots();
    if (!Number.isInteger(targetSlot) || targetSlot < 0 || targetSlot >= maxSlots) return false;
    const entry = this.roster.find((r) => r.peerId === peerId);
    if (!entry) return false;
    if (entry.slot === targetSlot) return true;
    const occupied = this.roster.some((r) => r.slot === targetSlot && r.peerId !== peerId);
    if (occupied) return false;
    entry.slot = targetSlot;
    this._broadcastRoster();
    return true;
  }

  _switchPeerTeam(peerId) {
    if (!this.isHost) return false;
    const entry = this.roster.find((r) => r.peerId === peerId);
    if (!entry) return false;
    const maxSlots = this._maxSlots();
    const targetSlots =
      entry.slot % 2 === 0
        ? maxSlots === 4
          ? [1, 3]
          : [1]
        : maxSlots === 4
        ? [0, 2]
        : [0];
    const freeTarget = this._findFirstFreeSlot(targetSlots);
    if (freeTarget === -1 || freeTarget % 2 === entry.slot % 2) return false;
    return this._movePeerToSlot(peerId, freeTarget);
  }

  requestMoveSlot(targetSlot) {
    if (this.isHost) {
      return this._movePeerToSlot('local', targetSlot);
    }
    if (this.hostConn && this.hostConn.open) {
      this.hostConn.send({ type: 'move_slot', targetSlot });
      return true;
    }
    return false;
  }

  requestSwitchTeam() {
    if (this.isHost) {
      return this._switchPeerTeam('local');
    }
    if (this.hostConn && this.hostConn.open) {
      this.hostConn.send({ type: 'switch_team' });
      return true;
    }
    return false;
  }

  setLobbyFormat(newFormat) {
    if (!this.isHost) return { ok: false, reason: 'hostOnly' };
    if (newFormat !== '1v1' && newFormat !== '2v2') return { ok: false, reason: 'invalidFormat' };
    if (newFormat === '1v1') {
      if (this.roster.length > 2) {
        this.onError?.('tooManyFor1v1');
        return { ok: false, reason: 'tooManyFor1v1' };
      }
      // Relocate any player sitting in slot 2 or 3 into an open slot in [0, 1]
      const used = new Set(this.roster.filter((r) => r.slot < 2).map((r) => r.slot));
      for (const entry of this.roster) {
        if (entry.slot >= 2) {
          const dest = !used.has(0) ? 0 : !used.has(1) ? 1 : 0;
          entry.slot = dest;
          used.add(dest);
        }
      }
    }
    this.format = newFormat;
    this._broadcastRoster();
    return { ok: true };
  }

  disconnect() {
    // Locally closing a room must never trigger the guest's host-lost dialog.
    this.connected = false;
    this.matchStarted = false;
    for (const conn of this.connections.values()) {
      try {
        conn.close();
      } catch (_) {}
    }
    this.connections.clear();
    this.guestInputs.clear();
    if (this.hostConn) {
      try {
        this.hostConn.close();
      } catch (_) {}
      this.hostConn = null;
    }
    if (this.peer) {
      try {
        this.peer.destroy();
      } catch (_) {}
      this.peer = null;
    }
    this.isHost = false;
    this.roomCode = '';
    this.myPeerId = 'local';
    this.mySlot = 0;
    this.format = '1v1';
    this.mode = 'fever';
    this.roster = [];
  }

  createRoom({
    format = '1v1',
    mode = 'fever',
    charId = 'power',
    playstyleId = null,
    armorColorId = null,
    paddleColorId = null,
    paddleId = null,
    helmetId = null,
    pattern = null,
    skillId = 'inferno_smash',
    playerName = 'Host',
  }) {
    return new Promise((resolve, reject) => {
      try {
        this._ensurePeerJS();
      } catch (e) {
        reject(e);
        return;
      }
      this.disconnect();
      this.isHost = true;
      this.myPeerId = 'local';
      this.mySlot = 0;
      this.format = format;
      this.mode = mode;
      this.roomCode = randomRoomCode();

      // Slot assignment: 1v1 => [0: Blue, 1: Red]; 2v2 => [0: Blue1, 1: Red1, 2: Blue2, 3: Red2]
      this.roster = [
        {
          slot: 0,
          name: playerName,
          charId,
          playstyleId: playstyleId || charId,
          armorColorId: armorColorId || null,
          paddleColorId: paddleColorId || null,
          paddleId: paddleId || null,
          helmetId: helmetId || null,
          pattern: pattern || null,
          skillId,
          isHost: true,
          isHuman: true,
          peerId: 'local',
        },
      ];

      this.peer = new window.Peer(ROOM_PREFIX + this.roomCode, { debug: 0 });

      this.peer.on('open', () => {
        this.connected = true;
        this.onRosterChange?.(this.roster, this.roomCode, this.format);
        resolve(this.roomCode);
      });

      this.peer.on('error', (err) => {
        this.onError?.(err.message || String(err));
        reject(err);
      });

      this.peer.on('connection', (conn) => {
        const peerId = conn.peer;

        conn.on('open', () => {
          // Dynamically check current this.format so toggling 1v1 <-> 2v2 works for late joiners!
          const hostEntry = this.roster.find((r) => r.isHost);
          const preferred = hostEntry && hostEntry.slot % 2 === 1 ? [0, 2, 3, 1] : [1, 2, 3, 0];
          const existing = this.roster.find((r) => r.peerId === peerId);
          const freeSlot = existing ? existing.slot : this._findFirstFreeSlot(preferred);

          if (this.matchStarted || freeSlot === -1) {
            conn.send({ type: 'full' });
            setTimeout(() => {
              try {
                conn.close();
              } catch (_) {}
            }, 200);
            return;
          }

          this.connections.set(peerId, conn);

          conn.on('data', (msg) => {
            if (!msg || typeof msg !== 'object') return;
            if (msg.type === 'hello') {
              const already = this.roster.find((r) => r.peerId === peerId);
              let assignedSlot;
              if (already) {
                already.name = msg.name || already.name;
                already.charId = msg.charId || already.charId;
                already.playstyleId = msg.playstyleId || msg.charId || already.playstyleId;
                if ('armorColorId' in msg) already.armorColorId = msg.armorColorId || null;
                if ('paddleColorId' in msg) already.paddleColorId = msg.paddleColorId || null;
                if ('paddleId' in msg) already.paddleId = msg.paddleId || null;
                if ('helmetId' in msg) already.helmetId = msg.helmetId || null;
                if ('pattern' in msg) already.pattern = msg.pattern || null;
                already.skillId = msg.skillId ?? already.skillId;
                assignedSlot = already.slot;
              } else {
                const hEntry = this.roster.find((r) => r.isHost);
                const pref = hEntry && hEntry.slot % 2 === 1 ? [0, 2, 3, 1] : [1, 2, 3, 0];
                assignedSlot = this._findFirstFreeSlot(pref);
                if (this.matchStarted || assignedSlot === -1) {
                  conn.send({ type: 'full' });
                  setTimeout(() => {
                    try {
                      conn.close();
                    } catch (_) {}
                  }, 200);
                  return;
                }
                this.roster.push({
                  slot: assignedSlot,
                  name: msg.name || `Player ${assignedSlot + 1}`,
                  charId: msg.charId || 'technique',
                  playstyleId: msg.playstyleId || msg.charId || 'technique',
                  armorColorId: msg.armorColorId || null,
                  paddleColorId: msg.paddleColorId || null,
                  paddleId: msg.paddleId || null,
                  helmetId: msg.helmetId || null,
                  pattern: msg.pattern || null,
                  skillId: msg.skillId || null,
                  isHost: false,
                  isHuman: true,
                  peerId,
                });
              }
              this.roster.sort((a, b) => a.slot - b.slot);
              conn.send({
                type: 'welcome',
                slot: assignedSlot,
                format: this.format,
                mode: this.mode,
                roster: this.roster,
              });
              this._broadcastRoster();
            } else if (msg.type === 'move_slot') {
              this._movePeerToSlot(peerId, msg.targetSlot);
            } else if (msg.type === 'switch_team') {
              this._switchPeerTeam(peerId);
            } else if (msg.type === 'input' && msg.input) {
              const prev = this.guestInputs.get(peerId);
              const inc = msg.input;
              const merged = {
                moveX: inc.moveX || 0,
                moveZ: inc.moveZ || 0,
                charging: Boolean(inc.charging),
                chargeTime: inc.chargeTime || 0,
                chargeLevel: Math.max(prev?.chargeLevel || 0, inc.chargeLevel || 0),
              };
              for (const k of EDGE_INPUT_KEYS) {
                merged[k] = Boolean(inc[k] || prev?.[k]);
              }
              this.guestInputs.set(peerId, merged);
            }
          });

          conn.on('close', () => {
            if (this.connections.get(peerId) !== conn) return;
            this.connections.delete(peerId);
            this.guestInputs.delete(peerId);
            this.roster = this.roster.filter((r) => r.peerId !== peerId);
            this._broadcastRoster();
          });
        });
      });
    });
  }

  joinRoom(
    code,
    {
      charId = 'technique',
      playstyleId = null,
      armorColorId = null,
      paddleColorId = null,
      paddleId = null,
      helmetId = null,
      pattern = null,
      skillId = null,
      playerName = 'Guest',
    }
  ) {
    return new Promise((resolve, reject) => {
      try {
        this._ensurePeerJS();
      } catch (e) {
        reject(e);
        return;
      }
      this.disconnect();
      this.isHost = false;
      this.roomCode = code.trim().toUpperCase();

      this.peer = new window.Peer(undefined, { debug: 0 });
      this.peer.on('open', (id) => {
        this.myPeerId = id;
        const conn = this.peer.connect(ROOM_PREFIX + this.roomCode, { reliable: true });
        this.hostConn = conn;

        const timeout = setTimeout(() => {
          reject(new Error('Connection timed out. Check room code.'));
        }, 9000);

        conn.on('open', () => {
          conn.send({
            type: 'hello',
            name: playerName,
            charId,
            playstyleId: playstyleId || charId,
            armorColorId: armorColorId || null,
            paddleColorId: paddleColorId || null,
            paddleId: paddleId || null,
            helmetId: helmetId || null,
            pattern: pattern || null,
            skillId,
          });
        });

        conn.on('data', (msg) => {
          if (conn !== this.hostConn || !msg || typeof msg !== 'object') return;
          if (msg.type === 'full') {
            clearTimeout(timeout);
            reject(new Error('Room full or match already started.'));
          } else if (msg.type === 'welcome') {
            clearTimeout(timeout);
            this.format = msg.format || this.format;
            this.mode = msg.mode || this.mode;
            this.roster = msg.roster || [];
            this.mySlot = typeof msg.slot === 'number' ? msg.slot : this.mySlot;
            this._syncMySlotFromRoster();
            this.connected = true;
            this.onRosterChange?.(this.roster, this.roomCode, this.format);
            resolve({ slot: this.mySlot, format: this.format, mode: this.mode, roster: this.roster });
          } else if (msg.type === 'roster') {
            this.roster = msg.roster || [];
            if (msg.format) this.format = msg.format;
            if (msg.mode) this.mode = msg.mode;
            this._syncMySlotFromRoster();
            this.onRosterChange?.(this.roster, this.roomCode, this.format);
          } else if (msg.type === 'start') {
            if (msg.config?.roster) {
              this.roster = msg.config.roster;
            }
            if (msg.config?.format) this.format = msg.config.format;
            if (msg.config?.mode) this.mode = msg.config.mode;
            this._syncMySlotFromRoster();
            this.onMatchStart?.(msg.config);
          } else if (msg.type === 'state') {
            this.onStateSnapshot?.(msg.snapshot);
          } else if (msg.type === 'event') {
            this.onGameEvent?.(msg.event);
          }
        });

        conn.on('close', () => {
          if (conn !== this.hostConn) return;
          const wasConnected = this.connected;
          this.connected = false;
          if (wasConnected) {
            this.onStatus?.('Disconnected from host.');
          }
        });
      });

      this.peer.on('error', (err) => {
        this.onError?.(err.message || String(err));
        reject(err);
      });
    });
  }

  _broadcast(payload) {
    for (const conn of this.connections.values()) {
      if (conn.open) {
        conn.send(payload);
      }
    }
  }

  broadcastStart(config) {
    if (!this.isHost) return;
    this.matchStarted = true;
    this._broadcast({ type: 'start', config });
  }

  broadcastState(snapshot) {
    if (!this.isHost) return;
    this._broadcast({ type: 'state', snapshot });
  }

  broadcastEvent(event) {
    if (!this.isHost) return;
    this._broadcast({ type: 'event', event });
  }

  sendGuestInput(input) {
    if (this.isHost || !this.hostConn || !this.hostConn.open) return;
    this.hostConn.send({ type: 'input', input });
  }

  consumeGuestInput(slotId) {
    const entry = this.roster.find((r) => r.slot === slotId && !r.isHost);
    if (!entry) return { moveX: 0, moveZ: 0 };
    const stored = this.guestInputs.get(entry.peerId);
    if (!stored) return { moveX: 0, moveZ: 0 };
    const snapshot = { ...stored };
    // Clear one-shot edge triggers after single host consumption
    for (const k of EDGE_INPUT_KEYS) {
      stored[k] = false;
    }
    stored.chargeLevel = 0;
    return snapshot;
  }

  getGuestInput(slotId) {
    return this.consumeGuestInput(slotId);
  }
}
