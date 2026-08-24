export const STATE_VERSION = 10;
export const STATE_KEY = `joy-friends-state-v${STATE_VERSION}`;

const TABS = new Set(['home', 'atlas', 'friends', 'shop', 'me']);
const UNREAD_TYPES = new Set(['match', 'friend', 'official', 'order']);
const PRODUCT_VARIANTS = {
  feed: ['3lb', '6lb', '12lb'],
  bundle: ['starter'],
  lens: ['32gb', '128gb'],
  feeder: ['moss', 'sand'],
  nyjer: ['2lb', '5lb'],
  water: ['12in', '16in'],
  perch: ['clear'],
  cap: ['meadow', 'saffron', 'sky'],
  shield: ['moss', 'sand'],
  'nikon-z8': ['body'],
  'nikon-z50ii': ['body'],
  'nikkor-180-600': ['z-mount'],
  'nikkor-600': ['z-mount'],
};
const VIDEO_FORMATS = new Set(['720p', '1080p', '2K']);
const HIGHLIGHT_DURATIONS = new Set(['10–15 sec', '15–30 sec', '30–60 sec']);
const ORDER_STATUSES = new Set(['ordered', 'shipping', 'in_transit', 'delivered']);
const SETTING_KEYS = ['arrival', 'aiMessages', 'orders', 'haptics', 'nightVision', 'ambientSound'];
const APPEARANCE_MODES = new Set(['light', 'dark']);
const FRIEND_IDS = new Set(['Pearl', 'Sunny', 'Ruby', 'Pip', 'Juniper']);

const isRecord = (value) => Boolean(value) && typeof value === 'object' && !Array.isArray(value);
const safeText = (value, maxLength) => typeof value === 'string' ? value.trim().slice(0, maxLength) : '';

function createDefaultFriendChats() {
  return {
    Pearl: [
      { from: 'friend', text: 'Good morning! I just whistled by your window. Did you see me raise my crest?' },
      { from: 'user', text: 'I did! Did you enjoy breakfast?' },
      { from: 'friend', text: 'I loved it! The fresh millet was my favorite. Maybe Ruby will join me next time.' },
    ],
    Sunny: [
      { from: 'friend', text: 'The garden is glowing today. I found fresh thistle seeds near the feeder.' },
      { from: 'user', text: 'Are those your favorite?' },
      { from: 'friend', text: 'Absolutely. I could spot them before I even landed.' },
    ],
    Ruby: [
      { from: 'friend', text: 'I watched the backyard from the cedar before coming down for breakfast.' },
      { from: 'user', text: 'Were you being careful?' },
      { from: 'friend', text: 'Always. A quiet look around makes the first bite even better.' },
    ],
    Pip: [
      { from: 'friend', text: 'The feeder was peaceful after the summer rain, so I stayed a little longer.' },
      { from: 'user', text: 'Did you bring a friend?' },
      { from: 'friend', text: 'Not today, but I heard another finch nearby.' },
    ],
    Juniper: [
      { from: 'friend', text: 'I made it back just as the garden started waking up.' },
    ],
  };
}

export function createDefaultState() {
  return {
    version: STATE_VERSION,
    activeTab: 'home',
    unknownConfirmed: false,
    birdAliases: { Pearl: 'JOJO' },
    birdNotes: {},
    birdStories: {},
    activeFriend: 'Pearl',
    unread: ['match', 'friend', 'order'],
    cart: { 'feed:3lb': 1 },
    chat: [
      { from: 'friend', text: 'Good morning! I just whistled by your window. Did you see me raise my crest?' },
      { from: 'user', text: 'I did! Did you enjoy breakfast?' },
      { from: 'friend', text: 'I loved it! The fresh millet was my favorite. Maybe Ruby will join me next time.' },
    ],
    friendChats: createDefaultFriendChats(),
    settings: {
      appearance: 'light',
      arrival: true,
      aiMessages: true,
      orders: true,
      haptics: true,
      nightVision: true,
      ambientSound: true,
    },
    device: {
      format: '1080p',
      highlightDuration: '15–30 sec',
      dailyHighlights: 3,
      sound: true,
    },
    orders: [
      { id: 'JF202608070018', amount: 24.99, items: 1, status: 'shipping', createdAt: 'Aug 7' },
    ],
  };
}

function sanitizeTextMap(value, maxLength) {
  if (!isRecord(value)) return {};
  return Object.fromEntries(Object.entries(value).slice(0, 24).flatMap(([key, text]) => {
    const safeKey = safeText(key, 32);
    const safeValue = safeText(text, maxLength);
    return safeKey && safeValue ? [[safeKey, safeValue]] : [];
  }));
}

function sanitizeMessages(value) {
  if (!Array.isArray(value)) return [];
  return value.slice(-50).flatMap((message) => {
    if (!isRecord(message) || !['user', 'friend'].includes(message.from)) return [];
    const text = safeText(message.text, 800);
    return text ? [{ from: message.from, text }] : [];
  });
}

export function sanitizeState(value) {
  const defaults = createDefaultState();
  if (!isRecord(value)) return defaults;

  const settings = { ...defaults.settings };
  if (isRecord(value.settings)) {
    SETTING_KEYS.forEach((key) => {
      if (typeof value.settings[key] === 'boolean') settings[key] = value.settings[key];
    });
    if (APPEARANCE_MODES.has(value.settings.appearance)) settings.appearance = value.settings.appearance;
  }

  const device = { ...defaults.device };
  if (isRecord(value.device)) {
    if (VIDEO_FORMATS.has(value.device.format)) device.format = value.device.format;
    if (HIGHLIGHT_DURATIONS.has(value.device.highlightDuration)) device.highlightDuration = value.device.highlightDuration;
    if (Number.isInteger(value.device.dailyHighlights)) device.dailyHighlights = Math.min(5, Math.max(1, value.device.dailyHighlights));
    if (typeof value.device.sound === 'boolean') device.sound = value.device.sound;
  }

  const cart = {};
  if (isRecord(value.cart)) {
    Object.entries(value.cart).forEach(([lineKey, quantity]) => {
      const parts = String(lineKey).split(':');
      const productId = parts[0];
      const variants = PRODUCT_VARIANTS[productId];
      const variantId = parts.length === 1 ? variants?.[0] : parts.length === 2 ? parts[1] : '';
      if (variants?.includes(variantId) && Number.isInteger(quantity) && quantity > 0) cart[`${productId}:${variantId}`] = Math.min(20, quantity);
    });
  }

  const sanitizedChat = sanitizeMessages(value.chat);
  const chat = sanitizedChat.length ? sanitizedChat : defaults.chat;
  const friendChats = {};
  FRIEND_IDS.forEach((friendId) => {
    const candidate = isRecord(value.friendChats) ? sanitizeMessages(value.friendChats[friendId]) : [];
    friendChats[friendId] = candidate.length
      ? candidate
      : friendId === 'Pearl'
        ? chat
        : defaults.friendChats[friendId];
  });

  const orders = Array.isArray(value.orders)
    ? value.orders.slice(-20).flatMap((order) => {
      if (!isRecord(order)) return [];
      const id = safeText(order.id, 40);
      const status = ORDER_STATUSES.has(order.status) ? order.status : 'ordered';
      const amount = Number(order.amount);
      if (!id || !Number.isFinite(amount) || amount < 0 || amount > 100000) return [];
      return [{
        id,
        amount: Math.round(amount * 100) / 100,
        items: Number.isInteger(order.items) ? Math.min(100, Math.max(1, order.items)) : 1,
        status,
        createdAt: safeText(order.createdAt, 40) || 'Recently',
      }];
    })
    : defaults.orders;

  return {
    version: STATE_VERSION,
    activeTab: TABS.has(value.activeTab) ? value.activeTab : defaults.activeTab,
    unknownConfirmed: Boolean(value.unknownConfirmed),
    birdAliases: { ...defaults.birdAliases, ...sanitizeTextMap(value.birdAliases, 18) },
    birdNotes: sanitizeTextMap(value.birdNotes, 80),
    birdStories: sanitizeTextMap(value.birdStories, 700),
    activeFriend: FRIEND_IDS.has(value.activeFriend) ? value.activeFriend : defaults.activeFriend,
    unread: Array.isArray(value.unread)
      ? [...new Set(value.unread.filter((item) => UNREAD_TYPES.has(item)))].slice(0, 4)
      : defaults.unread,
    cart: Object.keys(cart).length ? cart : {},
    chat: chat.length ? chat : defaults.chat,
    friendChats,
    settings,
    device,
    orders,
  };
}

export function loadPersistedState(storage, key = STATE_KEY) {
  try {
    const current = storage?.getItem(key);
    if (current) return sanitizeState(JSON.parse(current));
    const previous = storage?.getItem('joy-friends-state-v9') || storage?.getItem('joy-friends-state-v8') || storage?.getItem('joy-friends-state-v7');
    if (previous) return sanitizeState(JSON.parse(previous));
  } catch {
    // Storage may be unavailable in private browsing or restricted web views.
  }
  return createDefaultState();
}

export function savePersistedState(storage, state, key = STATE_KEY) {
  const safeState = sanitizeState(state);
  storage?.setItem(key, JSON.stringify(safeState));
  return safeState;
}
