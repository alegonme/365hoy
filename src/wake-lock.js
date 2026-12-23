export function watchScreen(isActive) {
  // Screen Wake Lock: best-effort, only for a visible meditation.
  // A rejected request is not retried until a new session or visibility cycle.
  let screenLock = null,
    wakePending = null,
    wakeEpoch = 0,
    pageSuspended = false;
  let wakeRetry = null,
    wakeRetried = false,
    wakeDenied = false;
  const wantsScreen = () => isActive() && !document.hidden && !pageSuspended;
  function clearWakeRetry() {
    if (wakeRetry !== null) {
      clearTimeout(wakeRetry);
      wakeRetry = null;
    }
  }
  function releaseSentinel(lock) {
    try {
      Promise.resolve(lock.release()).catch(() => {});
    } catch {}
  }
  function releaseScreen() {
    clearWakeRetry();
    wakeEpoch++;
    wakePending = null;
    wakeRetried = false;
    wakeDenied = false;
    const lock = screenLock;
    screenLock = null;
    if (lock && !lock.released) releaseSentinel(lock);
  }
  function retryScreen() {
    if (!wantsScreen() || wakeDenied || wakeRetry !== null) return;
    if (wakeRetried) {
      wakeDenied = true;
      return;
    }
    wakeRetried = true;
    wakeRetry = setTimeout(() => {
      wakeRetry = null;
      void keepScreen();
    }, 1500);
  }
  async function keepScreen() {
    if (!wantsScreen() || wakeDenied || screenLock || wakePending !== null || wakeRetry !== null) return;
    if (!window.isSecureContext || typeof navigator.wakeLock?.request !== 'function') return;
    const epoch = wakeEpoch;
    wakePending = epoch;
    try {
      const lock = await navigator.wakeLock.request('screen');
      if (epoch !== wakeEpoch || !wantsScreen()) {
        if (!lock.released) releaseSentinel(lock);
        return;
      }
      if (lock.released) {
        retryScreen();
        return;
      }
      screenLock = lock;
      lock.addEventListener('release', () => {
        if (screenLock === lock) {
          screenLock = null;
          retryScreen();
        }
      }, {
        once: true
      });
    } catch {
      if (epoch === wakeEpoch) wakeDenied = true;
    } finally {
      if (wakePending === epoch) wakePending = null;
    }
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) releaseScreen();else if (isActive()) void keepScreen();
  });
  window.addEventListener('pagehide', () => {
    pageSuspended = true;
    releaseScreen();
  });
  window.addEventListener('pageshow', () => {
    pageSuspended = false;
    if (isActive()) void keepScreen();
  });
  window.addEventListener('focus', () => {
    if (isActive()) void keepScreen();
  });
  return {
    keepScreen,
    releaseScreen
  };
}
