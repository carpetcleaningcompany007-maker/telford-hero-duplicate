/* Preview integration: submit only after the customer confirms their contact details. */
(() => {
  const endpoint = 'https://formspree.io/f/mdadzbbz';
  let stage = 1, first = null, sending = false;
  const submissionId = globalThis.crypto?.randomUUID?.() || (Date.now() + '_' + Math.random().toString(36).slice(2));
  document.addEventListener('submit', async event => {
    const form = event.target;
    if (form.id !== 'quoteStepOne') return;
    event.preventDefault(); event.stopImmediatePropagation();
    if (!form.reportValidity() || sending) return;
    if (stage === 1) {
      const d = new FormData(form);
      first = {building_type:d.get('building_type'), rooms:d.get('rooms'), stains:d.get('stains'), extras:d.getAll('extras')};
      form.innerHTML = `<div class="fields">
        <div class="field wide"><label for="lead-name">Your name *</label><input id="lead-name" name="name" autocomplete="name" required></div>
        <div class="field"><label for="lead-phone">Phone number</label><input id="lead-phone" name="phone" type="tel" autocomplete="tel"></div>
        <div class="field"><label for="lead-email">Email address</label><input id="lead-email" name="email" type="email" autocomplete="email"></div>
        <div class="field wide"><label for="lead-postcode">Postcode *</label><input id="lead-postcode" name="postcode" autocomplete="postal-code" required></div>
        <div class="field wide"><label for="lead-message">Anything else we should know?</label><textarea id="lead-message" name="message" rows="3"></textarea></div>
        <div class="field wide"><p id="lead-status" role="status" aria-live="polite"></p><button class="button" type="submit" style="width:100%">Send My Quote Request</button></div>
      </div><p class="privacy">Please provide a phone number or email address so we can reply.</p>`;
      stage = 2; form.querySelector('#lead-name').focus(); return;
    }
    const d = new FormData(form), phone = String(d.get('phone')||'').trim(), email = String(d.get('email')||'').trim();
    const status = form.querySelector('#lead-status'), postcode=String(d.get('postcode')||'').trim();
    if (!phone && !email) {status.textContent='Please add a phone number or email address.';form.querySelector('#lead-phone').focus();return;}
    if (!/^(GIR\s?0AA|[A-Z]{1,2}\d[A-Z\d]?\s?\d[A-Z]{2})$/i.test(postcode)) {status.textContent='Please enter your full UK postcode.';form.querySelector('#lead-postcode').focus();return;}
    const notes = [`Building: ${first.building_type}`, `Rooms: ${first.rooms}`, `Stains: ${first.stains}`, `Extras: ${first.extras.join(', ') || 'None'}`, String(d.get('message')||'').trim()].filter(Boolean).join('\n');
    d.set('message', notes); d.set('rooms', first.rooms);
    d.set('property', first.building_type === 'Commercial premises' ? 'Business' : first.building_type === 'Private home or residence' ? 'Home' : 'Other');
    d.set('service', first.extras.includes('Upholstery') ? 'Carpets and upholstery' : 'Carpet cleaning');
    d.set('area', 'Oxford');
    if (window.appoloAttribution) window.appoloAttribution.addTo(d);
    d.set('submission_id', submissionId);
    sending=true; const button=form.querySelector('button[type="submit"]');button.disabled=true;status.textContent='Sending your enquiry…';
    try {
      const res=await fetch(endpoint,{method:'POST',body:d,headers:{Accept:'application/json'}});
      if (!res.ok) throw new Error('Submission was not accepted');
      const finish=()=>{form.innerHTML='<div class="fields"><h3>Thank you for your enquiry</h3><p>We’ve received your details and will be in touch.</p></div>';};
      if (window.appoloAttribution) window.appoloAttribution.conversion(finish); else finish();
    } catch (_) {status.textContent='We couldn’t send your enquiry. Please try again or call 07936 838502.';button.disabled=false;sending=false;}
  },true);
  // Google can show an ad-specific forwarding number after advertising consent.
  let callTrackingConfigured = false;
  function configureCallTracking() {
    let consent = false;
    try { consent = localStorage.getItem('appolo_ad_measurement') === 'accepted'; } catch (_) {}
    if (!callTrackingConfigured && consent && typeof window.gtag === 'function') {
      callTrackingConfigured = true;
      window.gtag('config', 'AW-18306900054/VTxKCP2L1MwdENbAtJlE', {phone_conversion_number: '07936 838502'});
    }
  }
  configureCallTracking();
  document.addEventListener('click', event => {
    configureCallTracking();
    const a=event.target.closest('a[href]');
    let consent = false;
    try { consent = localStorage.getItem('appolo_ad_measurement') === 'accepted'; } catch (_) {}
    if (!a || !consent || typeof window.gtag !== 'function') return;
    const destination = a.href.startsWith('tel:') ? 'AW-18306900054/htOvCLGyy8wdENbAtJlE' : a.href.includes('wa.me/') ? 'AW-18306900054/UjznCJbQy8wdENbAtJlE' : '';
    if (destination) window.gtag('event', 'conversion', {send_to: destination, transport_type: 'beacon'});
  });
})();
