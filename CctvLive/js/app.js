'use strict';

/* Tizen 2.4 / WebKit 538.1: ES5 only; no external player libraries. */
window.onerror = function(msg, url, line) {
  var t = document.getElementById('overlay-title');
  var s = document.getElementById('overlay-sub');
  var o = document.getElementById('overlay');
  var sp = document.getElementById('spinner');
  if (t) t.textContent = '应用错误';
  if (s) s.textContent = String(msg) + ' @' + line;
  if (o) o.className = 'overlay';
  if (sp) sp.className = 'spinner hide';
  return false;
};

(function() {
  var $ = function(id) { return document.getElementById(id); };
  var items = [], logLines = [], av = null, list, player;
  var state = {
    index: 0, active: -1, phase: 'idle', req: 0, timer: null,
    own: false, blocked: false, full: false, debug: false, step: 'init',
    started: 0, tick: false, buffer: false, progress: -1, src: 0
  };

  function errorText(e) {
    if (e === null || typeof e === 'undefined') return 'no error details';
    if (typeof e !== 'object') return String(e);
    var p = [];
    try { if (e.name) p.push('name=' + e.name); } catch (ignore) {}
    try { if (typeof e.code !== 'undefined') p.push('code=' + e.code); } catch (ignore) {}
    try { if (e.message) p.push('message=' + e.message); } catch (ignore) {}
    if (p.length) return p.join(' | ');
    try { return JSON.stringify(e); } catch (ignore) { return String(e); }
  }

  function status(t) { $('status').textContent = t; }
  function trace(t) {
    var ms = state.started ? new Date().getTime() - state.started : 0;
    logLines.push('+' + ms + 'ms ' + t);
    if (logLines.length > 60) logLines.shift();
    $('trace').textContent = logLines.slice(-9).join('\n');
  }
  function overlay(title, sub, busy, showTrace) {
    $('overlay-title').textContent = title;
    $('overlay-sub').textContent = sub;
    $('spinner').className = busy ? 'spinner' : 'spinner hide';
    $('trace').className = showTrace ? 'trace' : 'trace hide';
    $('overlay').className = 'overlay';
  }
  function hideOverlay() { $('overlay').className = 'overlay hide'; }
  function nativeState() {
    if (!av) return 'UNAVAILABLE';
    try {
      if (typeof av.getState === 'function') return String(av.getState()).toUpperCase();
    } catch (e) { trace('getState ! ' + errorText(e)); }
    return 'UNKNOWN';
  }

  function setClasses() {
    document.body.className = (state.phase === 'playing' ? 'playing' : '') +
      (state.full ? ' theater' : '');
    document.documentElement.className = state.full ? 'theater' : '';
  }

  function channelUrls(ch) {
    if (ch.urls && ch.urls.length) return ch.urls;
    if (ch.url) return [ch.url];
    return [];
  }

  function updateList() {
    for (var i = 0; i < items.length; i++) {
      var ch = CHANNELS[i], cls = 'channel';
      if (!channelUrls(ch).length) cls += ' unverified';
      if (state.index === i) cls += ' selected';
      var label = ch.sourceStatus;
      if (state.active === i && state.phase === 'loading') label = '加载中';
      if (state.active === i && state.phase === 'playing') {
        label = state.buffer ? '缓冲中' : (state.tick ? '播放中（需看画面）' : '已调用 play');
        cls += ' playing';
      }
      items[i].el.className = cls;
      items[i].note.textContent = label || '待核验';
    }
  }

  function keepVisible() {
    var el = items[state.index].el;
    var r = el.getBoundingClientRect(), lr = list.getBoundingClientRect();
    if (r.top < lr.top) list.scrollTop -= lr.top - r.top;
    else if (r.bottom > lr.bottom) list.scrollTop += r.bottom - lr.bottom;
  }
  function showIdle() {
    var ch = CHANNELS[state.index];
    var urls = channelUrls(ch);
    overlay(state.blocked ? '请退出并重新启动' : 'CCTV 直播',
      ch.name + ' · ' + (state.blocked ? '播放器尚未安全释放' :
        (!av ? 'AVPlay 不可用' : (urls.length ? '按 Enter 播放' : '台源尚未通过 PC 核验'))),
      false, state.blocked || !av);
    status(!av ? '播放器不可用' : (state.blocked ? '需重启应用' : '就绪'));
  }
  function select(i) {
    state.index = (i + CHANNELS.length) % CHANNELS.length;
    state.src = 0;
    updateList();
    keepVisible();
    if (state.phase === 'idle') showIdle();
  }

  function cancelTimer() {
    if (state.timer !== null) { window.clearTimeout(state.timer); state.timer = null; }
  }

  /* Release only a player which this request owns. Separate stop and close.
     IDLE does not need stop; don't blindly call stop in older firmware. */
  function release() {
    if (!state.own || !av) return true;
    var s = nativeState(), after;
    trace('release state=' + s);
    if (s === 'READY' || s === 'PLAYING' || s === 'PAUSED') {
      try { av.stop(); trace('stop OK'); }
      catch (e) { trace('stop ! ' + errorText(e)); }
    }
    s = nativeState();
    if (s !== 'NONE') {
      try { av.close(); trace('close OK'); }
      catch (err) {
        trace('close ! ' + errorText(err));
        if (nativeState() !== 'NONE') return false;
      }
    }
    after = nativeState();
    trace('release final=' + after);
    if (after !== 'NONE' && after !== 'UNKNOWN') return false;
    state.own = false;
    return true;
  }

  /* Fail once, preserve exact phase/error, invalidate stale callbacks before
     touching AVPlay; defer release until the native callback has returned.
     If the channel has another source and the player released cleanly, switch
     to the next source automatically. */
  function fail(token, where, err, forceRestart) {
    if (token !== state.req || state.phase === 'error' || state.phase === 'cleanup') return;
    var primary = where + ': ' + errorText(err);
    var before = nativeState();
    trace('FAIL ' + primary + ' [state=' + before + ']');
    var failedIndex = state.active;
    var failedChannel = (failedIndex >= 0 && failedIndex < CHANNELS.length) ? CHANNELS[failedIndex] : null;
    var failedUrls = failedChannel ? channelUrls(failedChannel) : [];
    var nextSource = state.src + 1;
    var canTryNext = nextSource < failedUrls.length;
    state.req++;
    cancelTimer();
    state.phase = 'cleanup';
    state.full = false;
    state.debug = false;
    state.active = -1;
    setClasses();
    updateList();
    overlay('播放失败', primary + ' | state=' + before, false, true);
    status('错误：' + where);
    window.setTimeout(function() {
      if (forceRestart) {
        state.blocked = true;
        trace('native operation uncertain; release deferred to app exit');
      } else if (!release()) state.blocked = true;
      state.phase = 'error';
      if (!state.blocked && canTryNext && failedChannel) {
        state.src = nextSource;
        state.index = failedIndex;
        state.active = -1;
        state.full = false;
        setClasses();
        updateList();
        overlay('切换备用源', failedChannel.name + ' · 线路 ' + (state.src + 1), true, true);
        status('切换备用源');
        window.setTimeout(function() { playChannel(failedIndex); }, 300);
        return;
      }
      var suffix = state.blocked ? '；Back 退出后重开应用' : '；Enter 重试';
      overlay('播放失败', primary + ' | state=' + before + suffix, false, true);
      status(state.blocked ? '需重启应用' : '错误：' + where);
    }, 0);
  }

  /* AVPlay uses a fixed 1920x1080 coordinate plane even on UHD panels. */
  function rect() {
    if (state.full) return [0, 0, 1920, 1080];
    var r = player.getBoundingClientRect();
    var w = window.innerWidth || document.documentElement.clientWidth;
    var h = window.innerHeight || document.documentElement.clientHeight;
    if (!w || !h || r.right <= r.left || r.bottom <= r.top) throw new Error('invalid CSS viewport/player geometry');
    var x = Math.max(0, Math.min(1919, Math.round(r.left * 1920 / w)));
    var y = Math.max(0, Math.min(1079, Math.round(r.top * 1080 / h)));
    var right = Math.max(x + 1, Math.min(1920, Math.round(r.right * 1920 / w)));
    var bottom = Math.max(y + 1, Math.min(1080, Math.round(r.bottom * 1080 / h)));
    return [x, y, right - x, bottom - y];
  }
  function displayRect() {
    var r = rect();
    trace('setDisplayRect(' + r.join(',') + ')');
    av.setDisplayRect(r[0], r[1], r[2], r[3]);
    trace('setDisplayRect OK');
  }
  function changeFull(full) {
    if (state.phase !== 'playing') return;
    state.full = full;
    state.debug = false;
    setClasses();
    hideOverlay();
    /* Force layout synchronously before recalculating native rectangle. */
    try { displayRect(); }
    catch (e) {
      trace('resize ! ' + errorText(e));
      state.debug = true;
      overlay('显示区域错误', errorText(e) + ' · ← 关闭日志', false, true);
    }
  }

  function playChannel(i) {
    var ch = CHANNELS[i];
    var urls = channelUrls(ch);
    if (!av || state.blocked) { showIdle(); return; }
    if (!urls.length) {
      if (state.phase === 'playing') status(ch.name + '：待核验，保留当前播放');
      else overlay('台源待核验', ch.name + ' · 请在 PC 运行台源检查脚本', false, false);
      return;
    }
    if (state.phase === 'loading' || state.phase === 'cleanup') return;
    state.req++;
    cancelTimer();
    if (!release()) {
      state.blocked = true;
      state.phase = 'error';
      state.active = -1;
      state.full = false;
      setClasses(); updateList(); showIdle();
      return;
    }
    if (state.src >= urls.length || state.src < 0) state.src = 0;
    var url = urls[state.src];
    logLines = [];
    state.started = new Date().getTime();
    var token = state.req;
    state.phase = 'loading';
    state.active = i;
    state.full = false;
    state.debug = false;
    state.tick = false;
    state.buffer = false;
    state.progress = -1;
    setClasses(); updateList();
    overlay('正在加载', ch.name, true, true);
    status('加载中');
    trace(BUILD_LABEL + ' / ' + ch.id + ' / source ' + (state.src + 1) + '/' + urls.length);
    trace('initial state=' + nativeState());
    function current() { return token === state.req; }
    var listener = {
      onbufferingstart: function() {
        if (!current()) return;
        state.buffer = true;
        state.progress = -1;
        trace('buffer start');
        if (state.phase === 'playing') {
          status('缓冲中'); updateList();
        }
      },
      onbufferingprogress: function(p) {
        if (!current()) return;
        var bucket = Math.floor(Number(p) / 25);
        if (bucket !== state.progress) { state.progress = bucket; trace('buffer ' + p + '%'); }
      },
      onbufferingcomplete: function() {
        if (!current()) return;
        state.buffer = false;
        trace('buffer complete');
        if (state.phase === 'playing') { status(ch.name + ' · 播放中'); updateList(); }
      },
      oncurrentplaytime: function(ms) {
        if (!current() || state.tick) return;
        state.tick = true;
        trace('first currentplaytime=' + ms);
        if (state.phase === 'playing') { status(ch.name + ' · 播放中'); updateList(); }
      },
      onevent: function(ev, data) {
        if (!current()) return;
        if (/error|fail|connect|resolution/i.test(String(ev))) {
          trace('event ' + ev + ' ' + errorText(data).slice(0, 120));
        }
      },
      onerror: function(err) {
        fail(token, 'listener.onerror @' + state.step, err, false);
      },
      onstreamcompleted: function() { fail(token, 'onstreamcompleted', '流结束（若为测试 VOD 属正常）', false); }
    };
    try {
      state.step = 'open';
      trace('open ' + url.split('?')[0]);
      av.open(url);
      state.own = true;
      if (!current()) return;
      trace('open OK; state=' + nativeState());
      state.step = 'setListener';
      av.setListener(listener);
      if (!current()) return;
      trace('setListener OK');
      state.step = 'setDisplayRect';
      displayRect();
      if (!current()) return;
      state.step = 'prepareAsync.wait';
      trace('prepareAsync BEGIN; state=' + nativeState());
      state.timer = window.setTimeout(function() {
        fail(token, 'prepareAsync.timeout', '20 秒没有准备回调', true);
      }, 20000);
      av.prepareAsync(function() {
        if (!current()) return;
        cancelTimer();
        state.step = 'prepareAsync.success';
        var s = nativeState();
        trace('prepareAsync OK; state=' + s);
        if (s !== 'READY' && s !== 'UNKNOWN') {
          fail(token, state.step, 'expected READY, got ' + s, false);
          return;
        }
        try {
          state.step = 'play';
          trace('play BEGIN');
          av.play();
          if (!current()) return;
          trace('play OK; state=' + nativeState());
          state.step = 'playing';
          state.phase = 'playing';
          setClasses(); updateList();
          hideOverlay();
          status(ch.name + (state.tick ? ' · 播放中' : ' · play 已返回，检查画面/声音'));
        } catch (e) { fail(token, state.step, e, false); }
      }, function(err) { fail(token, 'prepareAsync.error', err, false); });
    } catch (e) {
      var uncertain = state.step === 'open' && nativeState() !== 'NONE';
      fail(token, state.step, e, uncertain);
    }
  }

  function exitApp() {
    state.req++; cancelTimer();
    if (state.phase === 'playing') release();
    try { window.tizen.application.getCurrentApplication().exit(); }
    catch (e) { overlay('退出失败', errorText(e) + ' · 使用遥控器 Home 离开', false, true); }
  }
  function keydown(e) {
    var k = e.keyCode || e.which;
    if (k !== 38 && k !== 40 && k !== 13 && k !== 37 && k !== 39 &&
        k !== 10009 && k !== 27 && k !== 8) return;
    if (e.preventDefault) e.preventDefault();
    if (k === 10009 || k === 27 || k === 8) {
      if (state.debug && state.phase === 'playing') { state.debug = false; hideOverlay(); }
      else if (state.full && state.phase === 'playing') changeFull(false);
      else exitApp();
    } else if (k === 38 || k === 40) {
      if (state.full) changeFull(false);
      select(state.index + (k === 38 ? -1 : 1));
    } else if (k === 39 && state.phase === 'playing') {
      state.debug = true;
      overlay('播放诊断', CHANNELS[state.active].name + ' · ← 或 Back 关闭', false, true);
    } else if (k === 37 && state.debug) {
      state.debug = false; hideOverlay();
    } else if (k === 13) {
      if (state.phase === 'loading' || state.phase === 'cleanup') return;
      if (state.phase === 'playing' && state.index === state.active) changeFull(!state.full);
      else playChannel(state.index);
    }
  }

  function init() {
    player = $('player'); list = $('channels');
    try { av = window.webapis && window.webapis.avplay; }
    catch (e) { trace('AVPlay init ! ' + errorText(e)); }
    $('avplay-note').textContent = (av ? 'AVPlay 就绪' : 'AVPlay 不可用') + ' | ' + BUILD_LABEL;
    for (var i = 0; i < CHANNELS.length; i++) {
      (function(idx) {
        var li = document.createElement('li'), lab = document.createElement('span'), note = document.createElement('span');
        lab.className = 'channel-label';
        lab.textContent = CHANNELS[idx].name;
        note.className = 'channel-note';
        li.appendChild(lab); li.appendChild(note);
        li.onclick = function() { select(idx); };
        list.appendChild(li);
        items.push({el: li, note: note});
      })(i);
    }
    trace('init state=' + nativeState());
    updateList(); showIdle();
    document.addEventListener('keydown', keydown, false);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, false);
  else init();
})();
