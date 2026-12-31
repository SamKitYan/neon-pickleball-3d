// Local message transport for browser tests without ICE connectivity.
// The game code still handles the handshake, rosters, inputs and snapshots.
class Emitter extends EventTarget {
  on(type, callback) { this.addEventListener(type, e => callback(e.detail)); }
  emit(type, detail) { this.dispatchEvent(new CustomEvent(type, { detail })); }
}

class Link extends Emitter {
  constructor(peer, owner) {
    super();
    this.peer = peer;
    this.owner = owner;
    this.open = false;
  }
  send(data) { this.owner.post(this.peer, 'data', data); }
  close() {
    if (!this.open) return;
    this.open = false;
    this.owner.post(this.peer, 'close');
    this.emit('close');
  }
}

window.Peer = class extends Emitter {
  constructor(id) {
    super();
    this.id = id || crypto.randomUUID();
    this.channel = new BroadcastChannel('match-test');
    this.channel.onmessage = ({ data: msg }) => {
      if (msg.to !== this.id) return;
      if (msg.type === 'connect') {
        this.link = new Link(msg.from, this);
        this.emit('connection', this.link);
        this.post(msg.from, 'open');
        this.link.open = true;
        this.link.emit('open');
      } else {
        if (msg.type === 'open') this.link.open = true;
        if (msg.type === 'close') this.link.open = false;
        this.link.emit(msg.type, msg.data);
      }
    };
    setTimeout(() => this.emit('open', this.id), 0);
  }
  post(to, type, data) { this.channel.postMessage({ to, type, data, from: this.id }); }
  connect(id) {
    this.link = new Link(id, this);
    this.post(id, 'connect');
    return this.link;
  }
  destroy() { this.channel.close(); }
};
