// Controlled player clock; does not verify live YouTube streaming.
export const youtubeFixture = `
window.__ytTest = { instances: [], requests: [] };
window.YT = {
  PlayerState: { UNSTARTED:-1, ENDED:0, PLAYING:1, PAUSED:2, BUFFERING:3, CUED:5 },
  Player: class {
    constructor(id, options) {
      this.options=options; this.id=options.videoId; this.state=-1; this.rate=1; this.volume=100;
      this.iframe=document.createElement('iframe'); this.iframe.id=id; this.iframe.src='about:blank';
      document.getElementById(id).replaceWith(this.iframe); window.__ytTest.instances.push(this);
    }
    emit(name, data) { if(name==='onStateChange') this.state=data; this.options.events[name]?.({target:this,data}); }
    loadVideoById(id) { this.id=id; this.state=-1; window.__ytTest.requests.push(id); }
    playVideo() { this.emit('onStateChange',1); }
    pauseVideo() { this.emit('onStateChange',2); }
    getPlayerState() { return this.state; }
    getVideoUrl() { return 'https://www.youtube.com/watch?v='+this.id; }
    getIframe() { return this.iframe; }
    getCurrentTime() { return this.time || 0; }
    getDuration() { return 600; }
    getAvailablePlaybackRates() { return [.5,.75,1,1.25,1.5,2]; }
    getPlaybackRate() { return this.rate; }
    setPlaybackRate(rate) { this.rate=rate; this.emit('onPlaybackRateChange',rate); }
    setVolume(v) { this.volume=v; }
    getVolume() { return this.volume; }
    mute() { this.muted=true; }
    unMute() { this.muted=false; }
    isMuted() { return !!this.muted; }
    seekTo(time) { this.time=time; this.lastSeek=time; }
    destroy() { this.iframe.remove(); }
  }
};
window.onYouTubeIframeAPIReady();
`;
