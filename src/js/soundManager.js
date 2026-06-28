var SoundManager = {
  _context: null,
  _enabled: true,
  _buffers: {},

  init: function () {
    try {
      this._context = new (window.AudioContext || window.webkitAudioContext)();
    } catch (e) {
      console.error('SoundManager: AudioContext creation failed', e);
      this._enabled = false;
      return;
    }
    this._enabled = localStorage.getItem('ocos_sound') !== 'false';
    this.preload();
  },

  _ensureContext: function () {
    if (this._context && this._context.state === 'suspended') {
      this._context.resume();
    }
  },

  _generateTone: function (frequency, duration, type, gainValue) {
    if (!this._context) return null;
    type = type || 'sine';
    gainValue = gainValue !== undefined ? gainValue : 0.3;
    var sampleRate = this._context.sampleRate;
    var length = Math.floor(sampleRate * duration);
    var buffer = this._context.createBuffer(1, length, sampleRate);
    var data = buffer.getChannelData(0);
    for (var i = 0; i < length; i++) {
      var t = i / sampleRate;
      var value = Math.sin(2 * Math.PI * frequency * t);
      var envelope = 1 - (i / length);
      data[i] = value * gainValue * envelope;
    }
    return buffer;
  },

  _generateSweep: function (startFreq, endFreq, duration, type, gainValue) {
    if (!this._context) return null;
    type = type || 'sine';
    gainValue = gainValue !== undefined ? gainValue : 0.3;
    var sampleRate = this._context.sampleRate;
    var length = Math.floor(sampleRate * duration);
    var buffer = this._context.createBuffer(1, length, sampleRate);
    var data = buffer.getChannelData(0);
    for (var i = 0; i < length; i++) {
      var t = i / sampleRate;
      var freq = startFreq + (endFreq - startFreq) * (t / duration);
      var value = Math.sin(2 * Math.PI * freq * t);
      var envelope = 1 - (i / length);
      data[i] = value * gainValue * envelope;
    }
    return buffer;
  },

  _generateNoise: function (duration, gainValue) {
    if (!this._context) return null;
    gainValue = gainValue !== undefined ? gainValue : 0.2;
    var sampleRate = this._context.sampleRate;
    var length = Math.floor(sampleRate * duration);
    var buffer = this._context.createBuffer(1, length, sampleRate);
    var data = buffer.getChannelData(0);
    for (var i = 0; i < length; i++) {
      data[i] = (Math.random() * 2 - 1) * gainValue * (1 - i / length);
    }
    return buffer;
  },

  _generateDualTone: function (freq1, freq2, duration, gainValue) {
    if (!this._context) return null;
    gainValue = gainValue !== undefined ? gainValue : 0.25;
    var sampleRate = this._context.sampleRate;
    var length = Math.floor(sampleRate * duration);
    var buffer = this._context.createBuffer(1, length, sampleRate);
    var data = buffer.getChannelData(0);
    var halfLength = Math.floor(length / 2);
    for (var i = 0; i < length; i++) {
      var freq = i < halfLength ? freq1 : freq2;
      var t = i / sampleRate;
      var value = Math.sin(2 * Math.PI * freq * t);
      var envelope = 1 - (i / length);
      data[i] = value * gainValue * envelope;
    }
    return buffer;
  },

  preload: function () {
    if (!this._context) return;
    this._buffers = {
      boot: this._generateSweep(440, 880, 0.5, 'sine', 0.3),
      click: this._generateTone(800, 0.05, 'sine', 0.2),
      close: this._generateSweep(600, 200, 0.15, 'sine', 0.25),
      open: this._generateSweep(300, 700, 0.15, 'sine', 0.25),
      error: this._generateTone(150, 0.3, 'square', 0.3),
      notification: this._generateDualTone(880, 660, 0.4, 0.25),
      shutdown: this._generateSweep(800, 100, 0.8, 'sine', 0.3),
      hover: this._generateTone(1000, 0.02, 'sine', 0.08)
    };
  },

  play: function (name) {
    if (!this._enabled || !this._context || !this._buffers[name]) return;
    this._ensureContext();
    var source = this._context.createBufferSource();
    source.buffer = this._buffers[name];
    source.connect(this._context.destination);
    source.start(0);
  },

  setEnabled: function (enabled) {
    this._enabled = !!enabled;
    localStorage.setItem('ocos_sound', this._enabled);
  },

  isEnabled: function () {
    return this._enabled;
  }
};

window.SoundManager = SoundManager;
