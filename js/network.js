// Free Serverless P2P Online Multiplayer (1v1 & 2v2 Rooms via PeerJS WebRTC)

const ROOM_PREFIX = 'pkblfvr26-';

function randomRoomCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < 4; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

export class OnlineNetwork {
  constructor() {
    this.peer = null;
    this.isHost = false;
    this.roomCode = '';
    this.mySlot = 0;
    this.connected = false;

    // Host manages guest connections keyed by slotId (1, 2, 3)
    this.connections = new Map();
    this.guestInputs = new Map();
    this.roster = []; // [{ slot, name, charId, isHost, isHuman, peerId }]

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

  disconnect() {
    for (const conn of this.connections.values()) {
      try { conn.close(); } catch (_) {}
    }
    this.connections.clear();
    this.guestInputs.clear();
    if (this.hostConn) {
      try { this.hostConn.close(); } catch (_) {}
      this.hostConn = null;
    }
    if (this.peer) {
      try { this.peer.destroy(); } catch (_) {}
      this.peer = null;
    }
    this.isHost = false;
    this.connected = false;
    this.roomCode = '';
    this.roster = [];
  }

  createRoom({ format = '1v1', mode = 'fever', charId = 'power', skillId = 'inferno_smash', playerName = 'Host' }) {
    return new Promise((resolve, reject) => {
      try {
        this._ensurePeerJS();
      } catch (e) {
        reject(e);
        return;
      }
      this.disconnect();
      this.isHost = true;
      this.mySlot = 0;
      this.format = format;
      this.mode = mode;
      this.roomCode = randomRoomCode();
      const maxSlots = format === '2v2' ? 4 : 2;

      // Slot assignment: 1v1 => [0: Blue, 1: Red]; 2v2 => [0: Blue1, 1: Red1, 2: Blue2, 3: Red2]
      this.roster = [
        { slot: 0, name: playerName, charId, skillId, isHost: true, isHuman: true, peerId: 'local' },
      ];

      this.peer = new window.Peer(ROOM_PREFIX + this.roomCode, { debug: 0 });

      this.peer.on('open', () => {
        this.connected = true;
        this.onRosterChange?.(this.roster, this.roomCode);
        resolve(this.roomCode);
      });

      this.peer.on('error', (err) => {
        this.onError?.(err.message || String(err));
        reject(err);
      });

      this.peer.on('connection', (conn) => {
        conn.on('open', () => {
          // Find first free slot
          const used = new Set(this.roster.map((r) => r.slot));
          let freeSlot = -1;
          for (let s = 1; s < maxSlots; s++) {
            if (!used.has(s)) {
              freeSlot = s;
              break;
            }
          }
          if (freeSlot === -1) {
            conn.send({ type: 'full' });
            setTimeout(() => conn.close(), 200);
            return;
          }

          this.connections.set(freeSlot, conn);
          conn.on('data', (msg) => {
            if (msg.type === 'hello') {
              this.roster.push({
                slot: freeSlot,
                name: msg.name || `Player ${freeSlot + 1}`,
                charId: msg.charId || 'technique',
                skillId: msg.skillId || null,
                isHost: false,
                isHuman: true,
                peerId: conn.peer,
              });
              this.roster.sort((a, b) => a.slot - b.slot);
              conn.send({
                type: 'welcome',
                slot: freeSlot,
                format: this.format,
                mode: this.mode,
                roster: this.roster,
              });
              this._broadcast({ type: 'roster', roster: this.roster });
              this.onRosterChange?.(this.roster, this.roomCode);
            } else if (msg.type === 'input') {
              this.guestInputs.set(freeSlot, msg.input);
            }
          });

          conn.on('close', () => {
            this.connections.delete(freeSlot);
            this.guestInputs.delete(freeSlot);
            this.roster = this.roster.filter((r) => r.slot !== freeSlot);
            this._broadcast({ type: 'roster', roster: this.roster });
            this.onRosterChange?.(this.roster, this.roomCode);
          });
        });
      });
    });
  }

  joinRoom(code, { charId = 'technique', skillId = null, playerName = 'Guest' }) {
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
      this.peer.on('open', () => {
        const conn = this.peer.connect(ROOM_PREFIX + this.roomCode, { reliable: false });
        this.hostConn = conn;

        const timeout = setTimeout(() => {
          reject(new Error('Connection timed out. Check room code.'));
        }, 9000);

        conn.on('open', () => {
          conn.send({ type: 'hello', name: playerName, charId, skillId });
        });

        conn.on('data', (msg) => {
          if (msg.type === 'full') {
            clearTimeout(timeout);
            reject(new Error('Room is full!'));
          } else if (msg.type === 'welcome') {
            clearTimeout(timeout);
            this.mySlot = msg.slot;
            this.format = msg.format;
            this.mode = msg.mode;
            this.roster = msg.roster;
            this.connected = true;
            this.onRosterChange?.(this.roster, this.roomCode);
            resolve({ slot: this.mySlot, format: this.format, mode: this.mode, roster: this.roster });
          } else if (msg.type === 'roster') {
            this.roster = msg.roster;
            this.onRosterChange?.(this.roster, this.roomCode);
          } else if (msg.type === 'start') {
            this.onMatchStart?.(msg.config);
          } else if (msg.type === 'state') {
            this.onStateSnapshot?.(msg.snapshot);
          } else if (msg.type === 'event') {
            this.onGameEvent?.(msg.event);
          }
        });

        conn.on('close', () => {
          this.connected = false;
          this.onStatus?.('Disconnected from host.');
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

  getGuestInput(slotId) {
    return this.guestInputs.get(slotId) || null;
  }
}
