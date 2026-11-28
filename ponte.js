(function() {
  const CANAL = 'consultorio-pedro-primos-2026';
  const NTFY_URL = `https://ntfy.sh/${CANAL}`;
  const NTFY_JSON = `${NTFY_URL}/json`;

  const origSetItem = Storage.prototype.setItem;
  Storage.prototype.setItem = function(key, value) {
    origSetItem.apply(this, arguments);
    if (key.startsWith('consultorio_')) {
      fetch(NTFY_URL, {
        method: 'POST',
        body: JSON.stringify({ key: key, value: value })
      }).catch(e => console.error('Erro na ponte:', e));
    }
  };

  function iniciarEscuta() {
    const eventSource = new EventSource(NTFY_JSON);
    eventSource.onmessage = function(e) {
      try {
        const msg = JSON.parse(e.data);
        if (msg.event === 'message' && msg.message) {
          const payload = JSON.parse(msg.message);
          if (payload.key && payload.value !== undefined) {
            origSetItem.call(localStorage, payload.key, payload.value);
            window.dispatchEvent(new StorageEvent('storage', {
              key: payload.key,
              newValue: payload.value
            }));
          }
        }
      } catch (err) {}
    };
    eventSource.onerror = function() {
      eventSource.close();
      setTimeout(iniciarEscuta, 3000);
    };
  }

  iniciarEscuta();
})();
