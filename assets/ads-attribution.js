/* Advertising measurement is optional and only starts after the visitor agrees. */
(() => {
  const preferenceKey = 'appolo_ad_measurement';
  const attributionKey = 'appolo_ad_visit';
  const tagId = 'AW-18306900054';
  let preference = '';
  try { preference = localStorage.getItem(preferenceKey) || ''; } catch (_) {}
  let started = false;
  let tagReady;

  function captureVisit() {
    if (preference !== 'accepted') return;
    const query = new URLSearchParams(location.search);
    const keys = ['gclid', 'gbraid', 'wbraid', 'utm_source', 'utm_medium', 'utm_campaign', 'utm_term'];
    const data = {};
    keys.forEach(key => { const value = query.get(key); if (value) data[key] = value.slice(0, 255); });
    if (!Object.keys(data).length) return;
    data.landing_page = location.origin + location.pathname;
    data.recorded_at = Date.now();
    try { sessionStorage.setItem(attributionKey, JSON.stringify(data)); } catch (_) {}
  }

  function enable() {
    if (started || preference !== 'accepted') return;
    started = true;
    window.dataLayer = window.dataLayer || [];
    window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };
    // Basic consent mode: nothing is sent to Google until advertising is allowed.
    window.gtag('consent', 'default', {ad_storage:'denied', ad_user_data:'denied', ad_personalization:'denied', analytics_storage:'denied'});
    window.gtag('consent', 'update', {ad_storage:'granted', ad_user_data:'granted', ad_personalization:'denied', analytics_storage:'denied'});
    window.gtag('js', new Date());
    window.gtag('config', tagId, {allow_google_signals: false});
    const script = document.createElement('script');
    script.async = true;
    script.src = 'https://www.googletagmanager.com/gtag/js?id=' + tagId;
    tagReady = new Promise(resolve => {
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
    });
    document.head.appendChild(script);
    captureVisit();
  }

  function settings() {
    let box = document.getElementById('appolo-ad-consent');
    if (box) { box.hidden = false; return; }
    box = document.createElement('div');
    box.id = 'appolo-ad-consent';
    box.setAttribute('role', 'region');
    box.setAttribute('aria-label', 'Advertising measurement choices');
    box.style.cssText = 'position:fixed;z-index:99999;bottom:0;left:0;right:0;padding:16px;background:#fff;color:#152a43;box-shadow:0 -2px 18px #001b3033;font:14px/1.45 Arial,sans-serif';
    const content = document.createElement('div');
    content.style.cssText = 'max-width:1000px;margin:auto;display:flex;align-items:center;gap:12px;flex-wrap:wrap';
    const explanation = document.createElement('p');
    explanation.style.cssText = 'flex:1 1 300px;margin:0';
    explanation.textContent = 'May we use Google advertising cookies to understand which adverts lead to enquiries? You can choose either option and change it later.';
    content.appendChild(explanation);
    [['Reject', 'rejected'], ['Allow', 'accepted']].forEach(([label, value]) => {
      const button = document.createElement('button');
      button.type = 'button'; button.textContent = label;
      button.style.cssText = 'font:600 14px Arial,sans-serif;padding:11px 18px;border:1px solid #173b64;border-radius:5px;background:#fff;color:#173b64;cursor:pointer';
      button.addEventListener('click', () => {
        preference = value;
        try { localStorage.setItem(preferenceKey, value); } catch (_) {}
        box.hidden = true;
        if (value === 'accepted') enable();
        else {
          try { sessionStorage.removeItem(attributionKey); } catch (_) {}
          if (started && typeof window.gtag === 'function') {
            window.gtag('consent', 'update', {ad_storage:'denied', ad_user_data:'denied', ad_personalization:'denied', analytics_storage:'denied'});
          }
          document.cookie.split(';').forEach(item => {
            const name = item.split('=')[0].trim();
            if (!/^_gcl_/.test(name)) return;
            document.cookie = name + '=; Max-Age=0; Path=/; SameSite=Lax';
            document.cookie = name + '=; Max-Age=0; Path=/; Domain=.appolocleaningservices.co.uk; SameSite=Lax';
          });
          // Reload so an already loaded Google tag stops running immediately.
          if (started) location.reload();
        }
      });
      content.appendChild(button);
    });
    box.appendChild(content); document.body.appendChild(box);
  }

  const link = document.createElement('button');
  link.type = 'button'; link.textContent = 'Advertising cookie choices';
  link.style.cssText = 'font:inherit;color:inherit;background:none;border:0;text-decoration:underline;cursor:pointer';
  link.addEventListener('click', settings);
  const footer = document.querySelector('footer');
  if (footer) footer.appendChild(link);
  else { link.style.cssText += ';position:fixed;bottom:0;right:0;z-index:100;background:white;color:#173b64;font-size:11px'; document.body.appendChild(link); }
  if (!preference) settings();
  else if (preference === 'accepted') enable();

  window.appoloAttribution = {
    addTo(formData) {
      formData.set('submission_id', (globalThis.crypto && globalThis.crypto.randomUUID ? globalThis.crypto.randomUUID() : Date.now() + '_' + Math.random().toString(36).slice(2)));
      if (preference !== 'accepted') return;
      try {
        const data = JSON.parse(sessionStorage.getItem(attributionKey) || '{}');
        if (!data.recorded_at || Date.now() - data.recorded_at > 30 * 60 * 1000) return;
        Object.keys(data).forEach(key => { if (key !== 'recorded_at') formData.set(key, data[key]); });
      } catch (_) {}
    },
    conversion(done) {
      if (preference !== 'accepted' || !started || typeof window.gtag !== 'function') return done();
      let complete = false;
      const finish = () => { if (!complete) { complete = true; done(); } };
      // Give a slow tag time to load, but never leave a successful enquiry waiting.
      Promise.race([tagReady, new Promise(resolve => setTimeout(() => resolve(false), 2000))]).then(ready => {
        if (!ready || preference !== 'accepted') return finish();
        window.gtag('event', 'conversion', {'send_to': tagId + '/hlR0CM2qxtwcENbAtJlE', 'event_callback': finish});
        setTimeout(finish, 2000);
      }).catch(finish);
    }
  };
})();
