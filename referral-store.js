// Browser-only demonstration. No bank confirmations or network transmission.
export const REFERRAL_KEY = 'vtb-travel-referral-v1';
export const CLIENT_EVENTS = ['site_opened', 'partner_link_opened', 'exchange_opened', 'code_created', 'card_opened', 'card_saved', 'branch_changed'];
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const partnerPattern = /^[a-zA-Z0-9_-]{1,64}$/;
const cities = ['vladivostok','moscow'];
export function sourceFrom(incoming, now = new Date().toISOString()) {
  const partnerId = typeof incoming?.partner === 'string' && partnerPattern.test(incoming.partner) ? incoming.partner : null;
  return { partnerId, channel: partnerId ? (['hotel','operator'].includes(incoming.source) ? incoming.source : 'partner') : 'direct', capturedAt: now };
}
function validSource(value) {
  return value && ['hotel','operator','partner','direct'].includes(value.channel) &&
    (value.channel === 'direct' ? value.partnerId === null : (typeof value.partnerId === 'string' && partnerPattern.test(value.partnerId))) && !Number.isNaN(Date.parse(value.capturedAt));
}
export function createReferralStore(storage, cryptoApi = globalThis.crypto, clock = () => new Date().toISOString()) {
  let memory;
  let persistent = true;
  const uuid = () => cryptoApi.randomUUID();
  const code = () => {
    const bytes = new Uint32Array(1);
    do { cryptoApi.getRandomValues(bytes); } while (bytes[0] >= 4000000000);
    return String(bytes[0] % 1000000000).padStart(9,'0').replace(/(.{3})(?=.)/g,'$1 ');
  };
  function read() {
    try {
      const raw = storage.getItem(REFERRAL_KEY);
      if (!raw) return memory;
      const v = JSON.parse(raw);
      if (v?.version !== 1 || !uuidPattern.test(v.visitorId) || !uuidPattern.test(v.tripId) || !validSource(v.attribution)) return memory;
      // Explicit allowlists: browser state can never claim a confirmed visit.
      const r = v.referral;
      const referral = r && uuidPattern.test(r.id) && /^\d{3} \d{3} \d{3}$/.test(r.displayCode) && cities.includes(r.city) && !Number.isNaN(Date.parse(r.createdAt))
        ? { id:r.id, displayCode:r.displayCode, city:r.city, branchId:r.city==='vladivostok'?'branch1054':null, createdAt:r.createdAt, status:'code_created', tripId:v.tripId, visitorId:v.visitorId } : null;
      memory = { version:1, visitorId:v.visitorId, tripId:v.tripId, createdAt:v.createdAt, attribution:{partnerId:v.attribution.partnerId,channel:v.attribution.channel,capturedAt:new Date(v.attribution.capturedAt).toISOString()}, referral,
        events:Array.isArray(v.events)?v.events.filter(e=>CLIENT_EVENTS.includes(e.type)&&uuidPattern.test(e.id)).slice(-200):[] };
    } catch { persistent = false; }
    return memory;
  }
  function write() {
    try { storage.setItem(REFERRAL_KEY,JSON.stringify(memory)); persistent = true; }
    catch { persistent = false; }
    return memory;
  }
  function record(type, details = {}) {
    if (!CLIENT_EVENTS.includes(type)) throw new Error('Only client demonstration events are allowed');
    memory.events.push({ id:uuid(), type, occurredAt:clock(), visitorId:memory.visitorId, tripId:memory.tripId, referralId:memory.referral?.id ?? null,
      ...(cities.includes(details.city)?{city:details.city}:{}),
      ...(type==='card_saved'?{delivery:'download_initiated'}:{}),
      ...(type==='partner_link_opened'?{observedSource:sourceFrom(details,clock())}:{}) });
    memory.events = memory.events.slice(-200);
  }
  function start(incoming, visitorId) {
    const now=clock();
    memory={version:1,visitorId:visitorId??uuid(),tripId:uuid(),createdAt:now,attribution:sourceFrom(incoming,now),referral:null,events:[]};
    record('site_opened');
    return write();
  }
  return {
    init(incoming) { return read() ?? start(incoming); },
    get() { return read() ?? memory; },
    isPersistent() { return persistent; },
    track(type,details) { read(); record(type,details); return write(); },
    ensure(city) {
      read();
      if (!memory.referral) {
        if(!cities.includes(city))throw new Error('Unknown city');
        memory.referral={id:uuid(),displayCode:code(),city,branchId:city==='vladivostok'?'branch1054':null,createdAt:clock(),status:'code_created',tripId:memory.tripId,visitorId:memory.visitorId};
        record('code_created',{city}); write();
      }
      return memory.referral;
    },
    changeCity(city) {
      read(); if(!memory.referral||!cities.includes(city))throw new Error('No current referral or unknown city');
      memory.referral.city=city; memory.referral.branchId=city==='vladivostok'?'branch1054':null;
      record('branch_changed',{city}); write(); return memory.referral;
    },
    newTrip(incoming) { read(); return start(incoming,memory?.visitorId); },
  };
}
