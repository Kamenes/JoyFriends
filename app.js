import { joyConfig } from './config.js';
import { createIdempotencyKey, createJoyServices, userFacingError } from './services.js';
import { loadPersistedState, savePersistedState } from './state.js';

(() => {
  'use strict';

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const services = createJoyServices(joyConfig);
  const persistentStorage = (() => {
    try { return globalThis.localStorage; } catch { return null; }
  })();
  const defaultCheckoutProfile = joyConfig.mode === 'demo'
    ? { recipient: 'Nes Wu', phone: '(617) 555-0138', address: '88 Beacon St, Boston, MA 02108' }
    : { recipient: '', phone: '', address: '' };

  const catalog = {
    feed: {
      name: 'All-Season Songbird Blend', brand: 'Joy Friends', category: 'Bird Food', icon: 'seed', art: 'food-art', badge: 'Bestseller',
      image: './assets/product-feed.jpg', imageAlt: 'Joy Friends All-Season Songbird Blend in a resealable pouch with seed ingredients',
      detail: 'A clean, no-filler blend for finches, chickadees, and cardinals.', rating: 4.9, reviews: 286, bought: '500+ bought this month', match: 'Top food match for Sunny, Ruby, and Pip',
      description: 'A backyard-ready mix of black oil sunflower, safflower, hulled sunflower, and finely cracked corn. The resealable, curbside-recyclable pouch keeps seed fresh between visits.',
      highlights: ['No artificial colors or fillers', 'Mess-reducing hulled ingredients', 'Resealable, curbside-recyclable pouch'],
      specs: [['Best for', 'Finches & songbirds'], ['Ingredients', '4-seed blend'], ['Storage', 'Cool, dry place']],
      variants: [{ id: '3lb', label: '3 lb', price: 24.99, compareAt: 29.99, stock: 'In stock' }, { id: '6lb', label: '6 lb', price: 42.99, compareAt: 49.99, stock: 'In stock' }, { id: '12lb', label: '12 lb', price: 74.99, compareAt: 89.99, stock: 'Only 7 left' }],
      delivery: 'FREE delivery Wednesday, Aug 12', returnPolicy: 'Free 30-day returns', reviewTitle: 'The birds noticed immediately', reviewCopy: 'Fresh, low-mess, and the finches found it on the first morning.',
    },
    bundle: {
      name: 'Feeder Starter Kit', brand: 'Joy Friends', category: 'Bird Care', icon: 'bag', art: 'bundle-art', badge: 'Save 20%',
      image: './assets/product-bundle.jpg', imageAlt: 'Joy Friends Feeder Starter Kit with bird food, seed tray, cleaning brush, and water cup',
      detail: 'The food and care essentials for a cleaner, happier feeder.', rating: 4.9, reviews: 153, bought: '300+ bought this month', match: 'A simple first setup for your current visitors',
      description: 'Start with the essentials: a 3 lb songbird blend, easy-clean seed tray, feeder brush, and fresh-water cup, packed as one ready-to-use kit.',
      highlights: ['Four coordinated feeder essentials', 'Food selected for common North American songbirds', 'Gift-ready, recyclable packaging'],
      specs: [['Includes', '4 essentials'], ['Setup', 'Under 5 minutes'], ['Fit', 'Most pole feeders']],
      variants: [{ id: 'starter', label: 'Starter Kit', price: 49.99, compareAt: 62.99, stock: 'In stock' }],
      delivery: 'FREE delivery Wednesday, Aug 12', returnPolicy: 'Free 30-day returns', reviewTitle: 'Everything I needed in one box', reviewCopy: 'The setup was easy and the cleaning brush is much better than the one I had.',
    },
    lens: {
      name: 'Joy Lens Mini', brand: 'Joy Friends Tech', category: 'Smart Feeders', icon: 'device', art: 'device-art', badge: 'New',
      image: './assets/product-lens.jpg', imageAlt: 'Joy Lens Mini compact smart bird camera and magnetic mount',
      detail: 'A compact 2K camera with color night vision and bird-aware motion capture.', rating: 4.8, reviews: 94, bought: '100+ bought this month', match: 'Works with your existing Backyard Feeder',
      description: 'Add a clear, close-up view to your feeder without replacing it. Joy Lens Mini records 2K clips, recognizes bird activity, and keeps the live view available in Joy Friends.',
      highlights: ['2K HDR video with color night vision', 'Bird-aware motion capture reduces false alerts', 'Weather-resistant housing and magnetic mount'],
      specs: [['Video', '2K HDR'], ['Field of view', '135°'], ['Weather rating', 'IP65']],
      variants: [{ id: '32gb', label: '32 GB', price: 149.99, stock: 'In stock' }, { id: '128gb', label: '128 GB', price: 169.99, stock: 'In stock' }],
      delivery: 'FREE delivery Thursday, Aug 13', returnPolicy: 'Free 30-day returns', reviewTitle: 'Small camera, wonderfully clear clips', reviewCopy: 'The magnetic mount made positioning easy and the morning footage looks crisp.',
    },
    feeder: {
      name: 'Joy Feeder Pro', brand: 'Joy Friends Tech', category: 'Smart Feeders', icon: 'feeder', art: 'feeder-art', badge: 'Most loved',
      image: './assets/product-feeder-moss.jpg', imageAlt: 'Joy Feeder Pro smart bird feeder in Moss Green',
      detail: 'An all-in-one smart feeder with 2K capture, solar power, and a wide perch.', rating: 4.8, reviews: 121, bought: '200+ bought this month', match: 'Best full upgrade for daily bird visits',
      description: 'A weather-ready smart feeder designed around clear bird portraits and easy care. The removable tray and wide perch make everyday refills and cleaning straightforward.',
      highlights: ['2K camera with live view and AI recognition', 'Solar roof extends time between charges', 'Tool-free tray removal for easy cleaning'],
      specs: [['Video', '2K HDR'], ['Capacity', '2.2 lb seed'], ['Weather rating', 'IP66']],
      variants: [{ id: 'moss', label: 'Moss Green', price: 229.99, stock: 'In stock', image: './assets/product-feeder-moss.jpg', imageAlt: 'Joy Feeder Pro smart bird feeder in Moss Green' }, { id: 'sand', label: 'Warm Sand', price: 229.99, stock: 'Ships in 2 days', image: './assets/product-feeder-sand.jpg', imageAlt: 'Joy Feeder Pro smart bird feeder in Warm Sand' }],
      delivery: 'FREE delivery Friday, Aug 14', returnPolicy: 'Free 30-day returns', reviewTitle: 'The easiest feeder camera I have used', reviewCopy: 'Refilling takes seconds and the app identified a chickadee the first day.',
    },
    nyjer: {
      name: 'Nyjer Finch Select', brand: 'Joy Friends', category: 'Bird Food', icon: 'flower', art: 'nyjer-art', badge: "Sunny's pick",
      image: './assets/product-nyjer.jpg', imageAlt: 'Joy Friends Nyjer Finch Select resealable bird seed pouch with nyjer seed',
      detail: 'Fine, fresh nyjer seed selected for goldfinches, siskins, and redpolls.', rating: 4.9, reviews: 173, bought: '400+ bought this month', match: "Sunny's favorite food based on 12 visits",
      description: 'Small-batch nyjer seed cleaned for consistent flow through finch feeders. Packed in an opaque resealable pouch to help protect freshness.',
      highlights: ['100% nyjer seed', 'Sized for finch-tube feeders', 'Opaque pouch protects freshness'],
      specs: [['Best for', 'Goldfinches'], ['Ingredient', '100% nyjer'], ['Storage', 'Cool, dry place']],
      variants: [{ id: '2lb', label: '2 lb', price: 18.99, stock: 'In stock' }, { id: '5lb', label: '5 lb', price: 37.99, stock: 'In stock' }],
      delivery: 'FREE delivery Wednesday, Aug 12', returnPolicy: 'Free 30-day returns', reviewTitle: 'A favorite with our goldfinches', reviewCopy: 'The seed smells fresh and flows cleanly through our tube feeder.',
    },
    water: {
      name: 'Ceramic Bird Bath', brand: 'Joy Friends Care', category: 'Bird Care', icon: 'drop', art: 'bath-art',
      image: './assets/product-bath.jpg', imageAlt: 'Shallow sage green glazed ceramic bird bath with a textured center',
      detail: 'A shallow, textured basin that is easy to rinse and comfortable to grip.', rating: 4.7, reviews: 68, bought: '100+ bought this month', match: 'Helpful during warm afternoons in your area',
      description: 'A stable glazed ceramic bath with a matte textured center for confident footing. Its shallow profile is sized for small and medium backyard birds.',
      highlights: ['Textured center improves grip', 'Food-safe glaze rinses clean', 'Low profile for safer bathing'],
      specs: [['Material', 'Glazed ceramic'], ['Depth', '1.5 in'], ['Care', 'Hand rinse']],
      variants: [{ id: '12in', label: '12 in', price: 32.99, stock: 'In stock' }, { id: '16in', label: '16 in', price: 44.99, stock: 'Only 5 left' }],
      delivery: 'FREE delivery Thursday, Aug 13', returnPolicy: 'Free 30-day returns', reviewTitle: 'Stable and easy to keep clean', reviewCopy: 'The shallow shape works well and the textured center gives small birds a good grip.',
    },
    perch: {
      name: 'Window Perch Mount', brand: 'Joy Friends Care', category: 'Bird Care', icon: 'perch', art: 'perch-art', badge: 'New',
      image: './assets/product-perch.jpg', imageAlt: 'Clear window bird perch with four suction mounts and a cushioned pad',
      detail: 'A clear, cushioned observation perch with reinforced suction mounts.', rating: 4.8, reviews: 47, bought: '50+ bought this month', match: 'A closer view without moving your camera',
      description: 'Bring short visits closer with a low-profile perch designed for exterior window glass. Four reinforced suction mounts and a grippy removable pad keep the perch secure and easy to maintain.',
      highlights: ['Four reinforced suction mounts', 'Removable, washable grip pad', 'Clear frame preserves the view'],
      specs: [['Width', '11.8 in'], ['Capacity', 'Up to 2 lb'], ['Surface', 'Exterior glass']],
      variants: [{ id: 'clear', label: 'Clear', price: 26.99, stock: 'In stock' }],
      delivery: 'FREE delivery Thursday, Aug 13', returnPolicy: 'Free 30-day returns', reviewTitle: 'A much closer morning view', reviewCopy: 'It feels sturdy on the glass and the clear frame stays out of the way.',
    },
    cap: {
      name: 'Birds Summer Cap', brand: 'AI Friends', category: 'AI Accessories', icon: 'cap', art: 'skin-art',
      image: './assets/product-cap-meadow.jpg', imageAlt: 'Birds Summer Cap in Meadow Green on a Bird Friend avatar',
      detail: 'A playful digital accessory for compatible Bird Friend avatars.', rating: 4.9, reviews: 82, bought: 'Popular with Bird Friends fans', match: 'Made for your Bird Friends',
      description: 'Give a compatible Bird Friend avatar a small seasonal detail in profiles, chats, and shared Friend cards. The accessory syncs across devices signed in to your Joy Friends account.',
      highlights: ['Fits compatible Bird Friend avatars', 'Appears in profiles, chats, and shares', 'Syncs across signed-in devices'],
      specs: [['Type', 'Digital accessory'], ['Friend', 'Compatible Bird Friends'], ['Delivery', 'Instant']],
      variants: [{ id: 'meadow', label: 'Meadow Green', price: 3.99, stock: 'Available', image: './assets/product-cap-meadow.jpg', imageAlt: 'Birds Summer Cap in Meadow Green on a Bird Friend avatar' }, { id: 'saffron', label: 'Saffron', price: 3.99, stock: 'Available', image: './assets/product-cap-saffron.jpg', imageAlt: 'Birds Summer Cap in Saffron on a Bird Friend avatar' }, { id: 'sky', label: 'Sky Blue', price: 3.99, stock: 'Available', image: './assets/product-cap-sky.jpg', imageAlt: 'Birds Summer Cap in Sky Blue on a Bird Friend avatar' }],
      delivery: 'Available instantly after purchase', returnPolicy: 'Digital purchase terms apply', reviewTitle: 'A sweet detail for shared Friend cards', reviewCopy: 'The Meadow color looks especially nice with Sunny’s bright summer feathers.', digital: true,
    },
    shield: {
      name: 'All-Weather Camera Shield', brand: 'Joy Friends Tech', category: 'Smart Feeders', icon: 'shield', art: 'shield-art',
      image: './assets/product-shield-moss.jpg', imageAlt: 'All-Weather Camera Shield in Moss Green fitted over a compact bird camera',
      detail: 'A UV-resistant hood that helps keep rain and glare away from your camera.', rating: 4.7, reviews: 56, bought: '100+ bought this month', match: 'Compatible with your Backyard Feeder camera',
      description: 'A lightweight camera hood designed to reduce direct sun glare and keep the lens area drier during passing rain. The tool-free mount fits Joy Lens Mini and Joy Feeder cameras.',
      highlights: ['UV-resistant, weather-ready material', 'Tool-free mounting hardware included', 'Helps reduce glare and rain spots'],
      specs: [['Material', 'UV-stable polymer'], ['Fit', 'Joy cameras'], ['Install', 'Tool-free']],
      variants: [{ id: 'moss', label: 'Moss Green', price: 34.99, stock: 'In stock', image: './assets/product-shield-moss.jpg', imageAlt: 'All-Weather Camera Shield in Moss Green fitted over a compact bird camera' }, { id: 'sand', label: 'Warm Sand', price: 34.99, stock: 'In stock', image: './assets/product-shield-sand.jpg', imageAlt: 'All-Weather Camera Shield in Warm Sand fitted over a compact bird camera' }],
      delivery: 'FREE delivery Thursday, Aug 13', returnPolicy: 'Free 30-day returns', reviewTitle: 'Simple protection that fits cleanly', reviewCopy: 'The lens stays noticeably cleaner after light rain and the mount feels secure.',
    },
    'nikon-z8': {
      name: 'Nikon Z8', brand: 'Nikon', category: 'Photography', icon: 'camera', art: 'photography-art', badge: 'Birding Pro',
      image: './assets/product-nikon-z8.png', imageAlt: 'Nikon Z8 full-frame mirrorless camera front view',
      detail: 'A 45.7MP full-frame flagship-class body with deep-learning subject detection and blackout-free viewing.', rating: 4.9, reviews: 74, bought: 'A top pro pick for wildlife photographers', match: 'Best for fast birds in flight and high-detail feather portraits',
      description: 'The Z8 brings Nikon’s stacked 45.7MP sensor, EXPEED 7 processing, deep-learning subject detection, and a blackout-free Real-Live Viewfinder into a compact professional body built for demanding field work.',
      highlights: ['Bird-aware subject detection with 3D tracking', '45.7MP stacked full-frame sensor', 'Up to 20 fps RAW and 120 fps high-speed capture'],
      specs: [['Sensor', '45.7MP FX'], ['Burst', '20 fps RAW'], ['Video', 'Up to 8K/60p']],
      variants: [{ id: 'body', label: 'Body only', price: 3499.95, stock: 'In stock' }],
      delivery: 'FREE insured delivery Friday, Aug 14', returnPolicy: 'Free 30-day returns', reviewTitle: 'Locks onto birds before I can', reviewCopy: 'The viewfinder stays clear during bursts and feather detail holds up beautifully when I crop.',
    },
    'nikon-z50ii': {
      name: 'Nikon Z50II', brand: 'Nikon', category: 'Photography', icon: 'camera', art: 'photography-art', badge: 'Bird AF',
      image: './assets/product-nikon-z50ii.png', imageAlt: 'Nikon Z50II compact mirrorless camera with vari-angle display',
      detail: 'A compact 20.9MP DX camera with dedicated bird detection, 3D tracking, and pre-release capture.', rating: 4.8, reviews: 52, bought: 'A favorite first birding camera', match: 'A lightweight entry point for backyard and trail bird photography',
      description: 'Z50II combines a lightweight DX body with Nikon’s EXPEED 7 processor, dedicated Bird mode, multi-subject autofocus, and up to 30 fps capture—making quick backyard action easier to follow.',
      highlights: ['Dedicated Bird detection mode', 'Up to 30 fps with Pre-Release Capture', 'Compact 20.9MP DX-format body'],
      specs: [['Sensor', '20.9MP DX'], ['Burst', 'Up to 30 fps'], ['Weight', '17.46 oz']],
      variants: [{ id: 'body', label: 'Body only', price: 1009.95, stock: 'In stock' }],
      delivery: 'FREE insured delivery Friday, Aug 14', returnPolicy: 'Free 30-day returns', reviewTitle: 'The easiest bird AF I have used', reviewCopy: 'Bird mode finds the eye quickly and the lighter body is comfortable for a full morning walk.',
    },
    'nikkor-180-600': {
      name: 'NIKKOR Z 180–600mm f/5.6–6.3 VR', brand: 'NIKKOR Z', category: 'Photography', icon: 'camera', art: 'photography-art', badge: 'Best for reach',
      image: './assets/product-nikkor-180-600.png', imageAlt: 'Nikon Z8 with NIKKOR Z 180-600mm super-telephoto zoom lens',
      detail: 'A versatile internal-zoom super-telephoto with 5.5-stop VR for birds, wildlife, and aviation.', rating: 4.9, reviews: 118, bought: 'One of our most requested birding lenses', match: 'Flexible framing for feeder portraits and distant birds in flight',
      description: 'Move from 180mm to 600mm with a short 70° zoom-ring turn while the lens length stays fixed. Built-in optical VR and balanced handling help keep distant, fast-moving birds sharp.',
      highlights: ['180–600mm internal zoom range', 'Up to 5.5 stops of optical VR', 'Fast, quiet stepping-motor autofocus'],
      specs: [['Range', '180–600mm'], ['Stabilization', '5.5-stop VR'], ['Weight', '68.96 oz']],
      variants: [{ id: 'z-mount', label: 'Nikon Z mount', price: 2099.95, compareAt: 2199.95, stock: 'In stock' }],
      delivery: 'FREE insured delivery Saturday, Aug 15', returnPolicy: 'Free 30-day returns', reviewTitle: 'The range I wanted for birds', reviewCopy: 'The internal zoom feels balanced and I can move from a perched bird to flight without losing the subject.',
    },
    'nikkor-600': {
      name: 'NIKKOR Z 600mm f/6.3 VR S', brand: 'NIKKOR Z', category: 'Photography', icon: 'camera', art: 'photography-art', badge: 'S-Line',
      image: './assets/product-nikkor-600.jpg', imageAlt: 'Nikon camera with NIKKOR Z 600mm f/6.3 VR S super-telephoto prime lens',
      detail: 'A lightweight S-Line 600mm prime with Phase Fresnel optics and up to 6 stops of VR.', rating: 4.9, reviews: 41, bought: 'Chosen by serious bird-in-flight photographers', match: 'Maximum reach with hand-held balance for distant and flying birds',
      description: 'Designed around a compact Phase Fresnel optical system, this 600mm S-Line prime places its center of gravity closer to the camera for responsive hand-held tracking and premium long-range detail.',
      highlights: ['600mm S-Line super-telephoto prime', 'Up to 6 stops of VR with supported bodies', 'Phase Fresnel design with balanced handling'],
      specs: [['Focal length', '600mm'], ['Maximum aperture', 'f/6.3'], ['Weight', '3.24 lb']],
      variants: [{ id: 'z-mount', label: 'Nikon Z mount', price: 4799.95, stock: 'Only 4 left' }],
      delivery: 'FREE insured delivery Saturday, Aug 15', returnPolicy: 'Free 30-day returns', reviewTitle: 'Long reach without the usual burden', reviewCopy: 'It balances closer to the body than expected and stays steady enough for hand-held flight tracking.',
    },
  };

  const productNameToId = Object.fromEntries(Object.entries(catalog).map(([id, item]) => [item.name, id]));
  const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
  const formatMoney = (amount) => usd.format(Number(amount || 0));

  function getVariant(productId, variantId) {
    const item = catalog[productId];
    if (!item) return null;
    return item.variants.find((variant) => variant.id === variantId) || item.variants[0];
  }

  function getProductImage(item, variant) {
    return {
      src: variant?.image || item.image,
      alt: variant?.imageAlt || item.imageAlt || item.name,
    };
  }

  function cartLineKey(productId, variantId) {
    const variant = getVariant(productId, variantId);
    return variant ? `${productId}:${variant.id}` : productId;
  }

  function resolveCartLine(lineKey, quantity = 0) {
    const [productId, variantId] = String(lineKey).split(':');
    const item = catalog[productId];
    const variant = getVariant(productId, variantId);
    return item && variant ? { lineKey, productId, item, variant, quantity } : null;
  }

  const birdData = {
    Sunny: { species: 'American Goldfinch', className: 'species-goldfinch', visits: 12, date: 'May 18', quote: 'The cheerful morning singer', mood: 'Ready for a bright morning ♪', story: 'AI story: In late April, Sunny followed blooming thistles north along the coast before finding a quiet breakfast stop in your backyard.' },
    Ruby: { species: 'Northern Cardinal', className: 'species-cardinal', visits: 8, date: 'June 3', quote: 'Careful, but always first', mood: 'Watching the garden closely', story: 'AI story: Ruby keeps to the same cedar-lined route each morning, watching from the fence before flying down to the feeder.' },
    Pip: { species: 'House Finch', className: 'species-house-finch', visits: 5, date: 'July 12', quote: 'A gentle regular who takes it slow', mood: 'Taking it slow today', story: 'AI story: Pip arrived from a nearby community garden and now stops by after summer rain, often with another finch close behind.' },
    Pearl: { species: 'Lutino Cockatiel', className: 'species-lutino-cockatiel', visits: 7, date: 'July 30', quote: 'The curious neighbor with a bright whistle', mood: 'Feeling bright today ♪', usualTime: 'Late morning', favoriteFood: 'Millet & pellets', trust: 'Very social', story: 'AI story: JOJO is a companion bird, so these visits follow a neighborhood routine rather than a wild migration. On calm mornings, JOJO comes outside with the family and settles on the familiar patio perch.' },
    Juniper: { species: 'American Goldfinch', className: 'species-goldfinch', visits: 6, date: 'July 28', quote: 'The reliable 6:30 AM visitor', mood: 'Here with the morning light', story: 'AI story: Juniper traces the first light across the neighborhood, returning to your feeder just as the garden begins to wake.' },
  };

  const speciesData = {
    'American Goldfinch': { className: 'species-goldfinch', latin: 'Spinus tristis', visits: 12, unlocked: 'May 18, 2026', feature: 'Bright yellow plumage, a black cap, and black wings with white bars', habit: 'often feeds in small flocks', food: 'thistle and sunflower seeds', activity: 'Early morning' },
    'Northern Cardinal': { className: 'species-cardinal', latin: 'Cardinalis cardinalis', visits: 9, unlocked: 'June 3, 2026', feature: 'A pointed crest, heavy orange-red bill, and bold red plumage on males', habit: 'forages in shrubs and low branches', food: 'seeds, fruit, and insects', activity: 'Dawn and dusk' },
    'House Finch': { className: 'species-house-finch', latin: 'Haemorhous mexicanus', visits: 6, unlocked: 'July 12, 2026', feature: 'Brown-streaked underparts with rosy red on the head and breast of adult males', habit: 'gathers around feeders and rooftops', food: 'seeds, buds, and berries', activity: 'Daytime' },
    'Black-capped Chickadee': { className: 'species-chickadee', latin: 'Poecile atricapillus', visits: 4, unlocked: 'July 24, 2026', feature: 'A black cap and bib, white cheeks, gray back, and buff flanks', habit: 'moves quickly through trees in small groups', food: 'insects, seeds, and suet', activity: 'All day' },
    'Lutino Cockatiel': { className: 'species-lutino-field-guide', latin: 'Nymphicus hollandicus', visits: 7, unlocked: 'July 30, 2026', feature: 'Pale cream-white plumage, a yellow face and crest, vivid orange cheek patches, a pale bill, and ruby-red eyes', habit: 'is a social companion bird that communicates through whistles and expressive body language', food: 'balanced pellets, leafy greens, and measured seed', foodLabel: 'Pellets & greens', activity: 'Morning & evening', note: 'The lutino mutation reduces dark melanin, creating pale plumage while retaining the cockatiel’s yellow head and orange cheek patches.', unlockEvent: 'JOJO was first identified and confirmed during a supervised backyard feeder visit on July 30, 2026. That visit unlocked the Lutino Cockatiel entry, and 7 visits have been recorded since.' },
  };

  const initialState = loadPersistedState(persistentStorage);
  if (joyConfig.mode === 'demo') {
    initialState.unknownConfirmed = false;
    delete initialState.birdAliases.Juniper;
    if (initialState.activeFriend === 'Juniper') initialState.activeFriend = 'Pearl';
  }

  const app = {
    state: initialState,
    activeTab: null,
    sheetOpen: false,
    sheetVersion: 0,
    lastFocus: null,
    toastTimer: null,
    checkoutPayment: 'apple-pay',
    checkoutProfile: { ...defaultCheckoutProfile },
    checkoutIdempotencyKey: '',
    productSelections: {},
    sharePayload: null,
    chatAbortController: null,
    activeChatRequest: '',
    liveAbortController: null,
    storyAbortController: null,
    checkoutAbortController: null,
    mutationAbortController: null,
    lastChatInput: '',
    busy: { chat: false, checkout: false, story: false, live: false },
  };

  function applyAppearance(appearance, animate = false) {
    const mode = appearance === 'dark' ? 'dark' : 'light';
    if (animate) {
      document.documentElement.classList.add('theme-changing');
      clearTimeout(app.themeTransitionTimer);
      app.themeTransitionTimer = setTimeout(() => document.documentElement.classList.remove('theme-changing'), 360);
    }
    document.documentElement.dataset.theme = mode;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', mode === 'dark' ? '#101512' : '#f3f4ee');
  }

  applyAppearance(app.state.settings.appearance);

  const sheet = $('#bottomSheet');
  const sheetBody = $('#sheetBody');
  const sheetGrabber = $('#sheetGrabber');
  const scrim = $('#scrim');
  const liveOverlay = $('#liveOverlay');
  const toast = $('#toast');
  const appViewport = $('#appViewport');
  const tabBar = $('.tab-bar');
  const deviceFrame = $('.device-frame');
  const connectionStatus = $('#connectionStatus');
  const liveState = $('#liveState');
  const liveVideo = $('#liveVideo');
  const demoLiveVideoUrl = './assets/jojo-live-loop.mp4';

  function saveState() {
    try {
      app.state = savePersistedState(persistentStorage, app.state);
    } catch {
      showToast('Unable to save changes on this device');
    }
  }

  function icon(id, className = '') {
    return `<svg class="${className}" aria-hidden="true"><use href="#i-${id}"></use></svg>`;
  }

  function escapeHtml(value) {
    return String(value).replace(/[&<>'"]/g, (character) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;',
    })[character]);
  }

  function showToast(message) {
    clearTimeout(app.toastTimer);
    toast.textContent = message;
    toast.classList.add('is-visible');
    app.toastTimer = setTimeout(() => toast.classList.remove('is-visible'), 2400);
  }

  function updateConnectionStatus() {
    if (navigator.onLine) {
      connectionStatus.hidden = true;
      connectionStatus.textContent = '';
      return;
    }
    connectionStatus.textContent = 'You’re offline. Saved birds, profiles, and settings are still available.';
    connectionStatus.hidden = false;
  }

  function showConnectionIssue(message) {
    connectionStatus.textContent = message;
    connectionStatus.hidden = false;
  }

  function haptic(pattern = 8) {
    if (app.state.settings.haptics && 'vibrate' in navigator) navigator.vibrate(pattern);
  }

  function setBackgroundInert(inert, keepTabBar = false) {
    appViewport.inert = inert;
    tabBar.inert = inert && !keepTabBar;
  }

  function cartCount() {
    return Object.values(app.state.cart).reduce((sum, quantity) => sum + quantity, 0);
  }

  function cartTotal() {
    return Object.entries(app.state.cart).reduce((sum, [lineKey, quantity]) => {
      const line = resolveCartLine(lineKey, quantity);
      return sum + (line?.variant.price || 0) * quantity;
    }, 0);
  }

  function updateBadges() {
    $$('.cart-count').forEach((badge) => {
      const count = cartCount();
      badge.textContent = count;
      badge.hidden = count === 0;
    });
    $$('.notification-count').forEach((badge) => {
      badge.textContent = app.state.unread.length;
      badge.hidden = app.state.unread.length === 0;
    });
  }

  function animateCartAdd(target, item) {
    const original = target.innerHTML;
    const originalLabel = target.getAttribute('aria-label');
    const compact = target.classList.contains('add-button');
    target.disabled = true;
    target.classList.add('is-added');
    target.innerHTML = compact ? icon('check') : `${icon('check')} Added`;
    target.setAttribute('aria-label', `${item.name} added to cart`);
    $$('.cart-count').forEach((badge) => {
      badge.classList.remove('bump');
      requestAnimationFrame(() => badge.classList.add('bump'));
    });
    setTimeout(() => {
      target.disabled = false;
      target.classList.remove('is-added');
      target.innerHTML = original;
      if (originalLabel) target.setAttribute('aria-label', originalLabel);
      else target.removeAttribute('aria-label');
    }, 720);
  }

  function birdName(baseName) {
    return app.state.birdAliases[baseName] || baseName;
  }

  function activeFriendId() {
    return birdData[app.state.activeFriend] ? app.state.activeFriend : 'Pearl';
  }

  function activeFriendChat(friendId = activeFriendId()) {
    const resolvedFriendId = birdData[friendId] ? friendId : activeFriendId();
    if (!app.state.friendChats || typeof app.state.friendChats !== 'object') app.state.friendChats = {};
    if (!Array.isArray(app.state.friendChats[resolvedFriendId])) app.state.friendChats[resolvedFriendId] = [];
    return app.state.friendChats[resolvedFriendId];
  }

  function applyBirdVisualClass(element, friendId, { fieldGuide = false } = {}) {
    if (!element) return;
    const knownClasses = [...new Set(Object.values(birdData).map((bird) => bird.className)), 'species-lutino-field-guide'];
    element.classList.remove(...knownClasses);
    element.classList.add(fieldGuide && friendId === 'Pearl' ? 'species-lutino-field-guide' : birdData[friendId]?.className || 'species-goldfinch');
  }

  function updateActiveFriendUI() {
    const friendId = activeFriendId();
    const friend = birdData[friendId];
    const displayName = birdName(friendId);
    const activeName = $('#activeFriendName');
    if (activeName) activeName.textContent = displayName;
    const trigger = $('.friend-picker-trigger');
    if (trigger) trigger.setAttribute('aria-label', `Switch AI Friend, currently ${displayName}`);
    const friendStatus = $('.friend-status b');
    if (friendStatus) friendStatus.textContent = displayName;
    const chatInput = $('#chatInput');
    if (chatInput) {
      chatInput.placeholder = `Message ${displayName}…`;
      chatInput.setAttribute('aria-label', `Message ${displayName}`);
    }
    const mood = $('.mood-bubble');
    if (mood) mood.textContent = friend.mood || 'Here with you today';
    const stillAvatar = $('.ai-friend-bird');
    applyBirdVisualClass(stillAvatar, friendId);
    if (stillAvatar) stillAvatar.setAttribute('aria-label', `${displayName}'s ${friend.species} avatar`);
    $$('.chat-avatar').forEach((avatar) => applyBirdVisualClass(avatar, friendId));
    syncActiveFriendAvatarMedia();
  }

  function syncActiveFriendAvatarMedia() {
    const hero = $('.friend-hero-header');
    const video = $('#aiFriendAvatarVideo');
    const stillAvatar = $('.ai-friend-bird');
    if (!hero || !video || !stillAvatar) return;
    const showsDigitalAvatar = activeFriendId() === 'Pearl';
    hero.classList.toggle('has-avatar-video', showsDigitalAvatar);
    video.hidden = !showsDigitalAvatar;
    stillAvatar.hidden = showsDigitalAvatar;
    if (showsDigitalAvatar && app.activeTab === 'friends' && !document.hidden) {
      video.play().catch(() => {});
    } else {
      video.pause();
    }
  }

  function birdNote(baseName) {
    return app.state.birdNotes?.[baseName] || birdData[baseName]?.quote || 'A favorite backyard visitor';
  }

  function birdStory(baseName) {
    const story = app.state.birdStories?.[baseName] || birdData[baseName]?.story || '';
    return baseName === 'Juniper' ? story.replace(/\bJuniper\b/g, birdName(baseName)) : story;
  }

  function friendPromptProfile(friendId) {
    const bird = birdData[friendId] || birdData.Sunny;
    return {
      displayName: birdName(friendId),
      userDescription: birdNote(friendId),
      currentMood: bird.mood || 'Here with you today.',
      travelStory: birdStory(friendId),
    };
  }

  function updateBirdLabels() {
    $$('[data-bird]').forEach((element) => {
      const name = birdName(element.dataset.bird);
      const label = $('strong', element) || $('.friend-copy b', element);
      if (label) label.textContent = name;
      const note = $('.friend-copy em', element);
      if (note) note.textContent = `“${birdNote(element.dataset.bird)}”`;
    });
    const heroTitle = $('.hero-copy h3');
    if (heroTitle) heroTitle.textContent = `${birdName('Pearl')} is having breakfast`;
    updateActiveFriendUI();
    const arrivalHero = $('.arrival-hero');
    if (arrivalHero) arrivalHero.setAttribute('aria-label', `${birdName('Pearl')} just arrived. Open live view`);
    const liveIdentity = $('.live-ai-card strong');
    if (liveIdentity) liveIdentity.textContent = `${birdName('Pearl')} · 98% confidence`;
    const highlightTitle = $('.highlight-info h4');
    if (highlightTitle) highlightTitle.textContent = `${birdName('Sunny')}'s morning concert`;
    const recommendationMeta = $('#shopResultsMeta');
    if (recommendationMeta && !$('#shopSearchInput')?.value.trim()) recommendationMeta.textContent = `Based on ${birdName('Pearl')}, Ruby & Pip's visits`;
  }

  function normalizeShopSearch(value) {
    return String(value || '').normalize('NFKD').toLowerCase().replace(/[–—−]/g, '-').replace(/\s+/g, ' ').trim();
  }

  function applyShopFilters() {
    const input = $('#shopSearchInput');
    if (!input) return;
    const query = normalizeShopSearch(input.value);
    const selectedCategory = $('[data-category].is-selected')?.dataset.category || 'all';
    const selectedCategoryLabel = $('[data-category].is-selected')?.textContent.trim() || 'Featured';
    let visibleCount = 0;

    $$('.product-card').forEach((card) => {
      const productId = $('[data-action="product-detail"]', card)?.dataset.id;
      const item = catalog[productId];
      const searchableText = item ? [
        item.name,
        item.brand,
        item.category,
        item.detail,
        item.description,
        ...(item.highlights || []),
        ...(item.specs || []).flat(),
      ].join(' ') : card.textContent;
      const normalizedSearchableText = normalizeShopSearch(searchableText);
      const matchesCategory = selectedCategory === 'all' || card.dataset.productCategory === selectedCategory;
      const matchesQuery = !query || normalizedSearchableText.includes(query);
      const visible = matchesCategory && matchesQuery;
      card.classList.toggle('is-filtered', !visible);
      if (visible) visibleCount += 1;
    });

    const clearButton = $('.shop-search-clear');
    const hero = $('.shop-hero');
    const grid = $('.product-grid');
    const emptyState = $('#shopEmptyState');
    const heading = $('#shopResultsHeading');
    const meta = $('#shopResultsMeta');
    if (clearButton) clearButton.hidden = !query;
    if (hero) hero.hidden = Boolean(query);
    if (grid) grid.hidden = visibleCount === 0;
    if (emptyState) emptyState.hidden = visibleCount !== 0;

    if (heading && meta) {
      if (query) {
        heading.textContent = 'Search results';
        meta.textContent = `${visibleCount} ${visibleCount === 1 ? 'result' : 'results'} for “${input.value.trim()}”`;
      } else if (selectedCategory !== 'all') {
        heading.textContent = selectedCategoryLabel;
        meta.textContent = `${visibleCount} ${visibleCount === 1 ? 'product' : 'products'}`;
      } else {
        heading.textContent = 'Recommended for your birds';
        meta.textContent = `Based on ${birdName('Pearl')}, Ruby & Pip's visits`;
      }
    }
  }

  function updateUnknownUI() {
    if (!app.state.unknownConfirmed) return;
    $('#unknownName').textContent = birdName('Juniper');
    $('#unknownTime').textContent = '6 visits';
    const card = $('#confirmCard');
    card.innerHTML = `<div class="confirm-icon">${icon('check')}</div><div class="confirm-copy"><span class="tiny-label">AI FRIENDS · PROFILE CREATED</span><h3>${escapeHtml(birdName('Juniper'))} is now one of your Bird Friends</h3><p>6 past visits were merged</p></div>${icon('chevron', 'chevron')}`;
  }

  function renderPersistentState() {
    updateBadges();
    updateBirdLabels();
    applyShopFilters();
    updateUnknownUI();
    if ($('.friend-count-copy')) $('.friend-count-copy').textContent = app.state.unknownConfirmed ? '5 named · All profiles confirmed' : '4 named · 1 to review';
    if ($('#friendReviewButton')) $('#friendReviewButton').hidden = app.state.unknownConfirmed;
    if ($('#juniperFriendCard')) $('#juniperFriendCard').hidden = !app.state.unknownConfirmed;
  }

  function switchTab(name, options = {}) {
    if (app.sheetOpen && sheet.classList.contains('allows-tabs')) closeSheet({ skipFocus: true });
    if (name === app.activeTab && !options.force) {
      const scroll = $(`.screen[data-screen="${name}"] .scroll-content`);
      scroll?.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    const tabOrder = ['home', 'atlas', 'friends', 'shop', 'me'];
    const previousName = app.activeTab;
    const previousScreen = previousName ? $(`.screen[data-screen="${previousName}"]`) : null;
    const nextScreen = $(`.screen[data-screen="${name}"]`);
    if (previousScreen && previousScreen !== nextScreen) {
      $$('video, audio', previousScreen).forEach((media) => {
        media.pause();
        media.controls = false;
      });
    }
    const direction = tabOrder.indexOf(name) >= tabOrder.indexOf(previousName) ? 1 : -1;
    $$('.screen').forEach((screen) => screen.classList.remove('is-exiting-left', 'is-exiting-right', 'is-preparing', 'enter-from-left', 'enter-from-right'));
    if (previousScreen && nextScreen && previousScreen !== nextScreen && !options.force) {
      const enteringClass = direction > 0 ? 'enter-from-right' : 'enter-from-left';
      const exitingClass = direction > 0 ? 'is-exiting-left' : 'is-exiting-right';
      nextScreen.classList.add('is-preparing', enteringClass);
      nextScreen.getBoundingClientRect();
      previousScreen.classList.add(exitingClass);
      previousScreen.classList.remove('is-active');
      requestAnimationFrame(() => {
        nextScreen.classList.add('is-active');
        nextScreen.classList.remove('is-preparing', enteringClass);
      });
      setTimeout(() => previousScreen.classList.remove(exitingClass), 300);
    } else {
      $$('.screen').forEach((screen) => screen.classList.toggle('is-active', screen === nextScreen));
    }
    app.activeTab = name;
    app.state.activeTab = name;
    $$('.tab-item').forEach((button) => {
      const active = button.dataset.tab === name;
      button.classList.toggle('is-active', active);
      if (active) button.setAttribute('aria-current', 'page');
      else button.removeAttribute('aria-current');
    });
    if (!options.skipSave) saveState();
    if (!options.quiet) haptic(6);
    syncActiveFriendAvatarMedia();
  }

  function openSheet(content, label = 'Details', options = {}) {
    const replacing = app.sheetOpen;
    const allowTabNavigation = Boolean(options.allowTabNavigation);
    app.sheetVersion += 1;
    if (!replacing) app.lastFocus = document.activeElement;
    sheetBody.innerHTML = content;
    sheetBody.scrollTop = 0;
    $$('.field-error', sheetBody).forEach((error) => {
      error.setAttribute('role', 'alert');
      error.setAttribute('aria-live', 'polite');
    });
    sheet.setAttribute('aria-label', label);
    sheet.setAttribute('aria-modal', String(!allowTabNavigation));
    sheet.classList.toggle('allows-tabs', allowTabNavigation);
    sheet.hidden = false;
    scrim.hidden = false;
    app.sheetOpen = true;
    deviceFrame.classList.add('sheet-present');
    deviceFrame.classList.toggle('sheet-tabs-enabled', allowTabNavigation);
    setBackgroundInert(true, allowTabNavigation);
    requestAnimationFrame(() => {
      scrim.classList.add('is-visible');
      sheet.classList.add('is-open');
      sheet.style.transform = '';
    });
    setTimeout(() => sheet.focus({ preventScroll: true }), replacing ? 30 : 280);
  }

  function closeSheet(options = {}) {
    if (!app.sheetOpen) return;
    $$('video, audio', sheetBody).forEach((media) => media.pause());
    app.storyAbortController?.abort();
    app.checkoutAbortController?.abort();
    app.mutationAbortController?.abort();
    app.busy.story = false;
    app.busy.checkout = false;
    app.sheetOpen = false;
    app.sheetVersion += 1;
    const closeVersion = app.sheetVersion;
    sheet.classList.remove('is-open');
    sheet.classList.remove('allows-tabs');
    sheet.setAttribute('aria-modal', 'true');
    scrim.classList.remove('is-visible');
    deviceFrame.classList.remove('sheet-present', 'sheet-tabs-enabled');
    sheet.style.transform = '';
    setBackgroundInert(false);
    setTimeout(() => {
      if (closeVersion !== app.sheetVersion || app.sheetOpen) return;
      sheet.hidden = true;
      scrim.hidden = true;
      sheetBody.innerHTML = '';
      if (!options.skipFocus && app.lastFocus instanceof HTMLElement) app.lastFocus.focus({ preventScroll: true });
    }, 360);
  }

  const titleRow = (title, subtitle = '') => `
    <div class="sheet-title-row">
      <div><h2>${escapeHtml(title)}</h2>${subtitle ? `<p>${escapeHtml(subtitle)}</p>` : ''}</div>
      <button class="sheet-close pressable" data-action="close-sheet" aria-label="Close">${icon('x')}</button>
    </div>`;

  function confirmationSheet() {
    if (app.state.unknownConfirmed) return profileSheet('Juniper');
    openSheet(`
      ${titleRow('Have you met this bird before?', 'AI found 3 matching traits across the last 30 days')}
      <div class="sheet-species-hero"><span class="sheet-species-portrait species-goldfinch" role="img" aria-label="American Goldfinch to review"></span></div>
      <div class="sheet-section"><h3>Why AI thinks this bird is a regular</h3><div class="evidence-list">
        <div class="evidence-row"><span>1</span><div><b>Left wing bar pattern</b><small>Placement and shape closely match</small></div><strong>96%</strong></div>
        <div class="evidence-row"><span>2</span><div><b>Bill shape and face markings</b><small>Similar to the July 28 visit</small></div><strong>92%</strong></div>
        <div class="evidence-row"><span>3</span><div><b>Early-morning routine</b><small>Usually arrives between 6:30–7:10 AM</small></div><strong>89%</strong></div>
      </div></div>
      <div class="sheet-section"><p>If you confirm, the past 6 visits will be merged into one Bird Friend profile. You can edit it later.</p></div>
      <div class="inline-service-error" id="confirmationError" role="alert"></div>
      <div class="sheet-actions"><button class="sheet-button pressable" data-action="not-same">Different bird</button><button class="sheet-button primary pressable" data-action="same-bird">Yes, create profile</button></div>
    `, 'Frequent visitor confirmation');
  }

  function nameNewBirdSheet() {
    openSheet(`
      ${titleRow('Name your Bird Friend', 'AI identified the species. You choose the name.')}
      <article class="new-friend-card">
        <div class="new-friend-match">
          <span class="new-friend-photo sheet-species-portrait species-goldfinch" role="img" aria-label="American Goldfinch identified by AI"></span>
          <div><span class="tiny-label">SPECIES MATCH · 96%</span><h3>American Goldfinch</h3><p>6 visits match this bird’s wing bars, bill shape, and morning routine.</p></div>
        </div>
        <form class="form-stack" id="newBirdProfileForm" novalidate>
          <div class="field"><label for="newBirdNameInput">Bird Friend name</label><input id="newBirdNameInput" data-field="new-bird-name" maxlength="18" autocomplete="off" placeholder="e.g. Clover" aria-describedby="newBirdNameHint"><span class="field-error" data-error="new-bird-name"></span></div>
          <p class="field-hint" id="newBirdNameHint">This name will appear in arrival alerts, the Bird Friends list, and AI chat.</p>
        </form>
      </article>
      <div class="inline-service-error" id="newProfileError" role="alert"></div>
      <div class="sheet-actions"><button class="sheet-button pressable" data-action="back-to-confirmation">Back</button><button class="sheet-button primary pressable" id="createNamedProfileButton" data-action="create-named-profile" disabled>Create Profile</button></div>
    `, 'Name a new Bird Friend');
    setTimeout(() => $('#newBirdNameInput')?.focus({ preventScroll: true }), 80);
  }

  function profileSheet(baseName) {
    const bird = birdData[baseName] || birdData.Sunny;
    const displayName = birdName(baseName);
    const hasDigitalAvatar = baseName === 'Pearl';
    const profileAvatar = hasDigitalAvatar
      ? `<video class="profile-sheet-avatar-video" src="./assets/jojo-digital-avatar.mp4" autoplay loop muted playsinline preload="auto" disablepictureinpicture disableremoteplayback tabindex="-1" aria-label="Animated 3D digital avatar of ${escapeHtml(displayName)}"></video>`
      : `<div class="profile-sheet-avatar ${bird.className}" role="img" aria-label="${escapeHtml(displayName)}"></div>`;
    const avatar3d = baseName === 'Sunny' ? `
      <div class="avatar-3d-card">
        <iframe src="./avatar-3d.html" title="Rotatable 3D avatar of ${escapeHtml(displayName)}" loading="lazy"></iframe>
        <span>${icon('spark')} Drag to rotate the 3D avatar</span>
      </div>` : '';
    openSheet(`
      ${titleRow('Bird Friend Profile', `${bird.species} · ${bird.visits} recorded visits`)}
      <div class="profile-sheet-head ${hasDigitalAvatar ? 'has-digital-avatar' : ''}">
        ${profileAvatar}
        <div class="profile-sheet-copy"><span class="tiny-label">AI FRIEND · #00${bird.visits}</span><h2>${escapeHtml(displayName)}</h2><p>First met · ${bird.date}</p></div>
      </div>
      <p class="profile-quote">“${escapeHtml(birdNote(baseName))}”</p>
      <button class="text-button pressable" data-action="edit-profile" data-bird="${baseName}">${icon('gear')} Edit name and profile</button>
      ${avatar3d}
      <div class="sheet-section"><h3>Habits and favorites</h3><div class="trait-grid"><div class="trait"><b>${escapeHtml(bird.usualTime || 'Morning')}</b><span>Usual time</span></div><div class="trait"><b>${escapeHtml(bird.favoriteFood || 'Nyjer seed')}</b><span>Favorite food</span></div><div class="trait"><b>${escapeHtml(bird.trust || 'Comfortable')}</b><span>Trust level</span></div></div></div>
      <div class="sheet-section"><h3>Travel story</h3><p><span id="travelStoryText">${escapeHtml(birdStory(baseName))}</span> <button class="text-button pressable" data-action="regenerate-story" data-bird="${baseName}">Write more</button></p><span class="inline-service-error" id="storyError" role="alert"></span></div>
      <div class="sheet-section"><h3>Recent visits</h3><div class="timeline"><div class="timeline-row"><i></i><div><b>Breakfast at the feeder</b><span>Stayed for 8 min 24 sec</span></div><time>Today</time></div><div class="timeline-row"><i></i><div><b>Brought a new friend</b><span>AI captured 2 highlights</span></div><time>Aug 7</time></div><div class="timeline-row"><i></i><div><b>Responded to your voice</b><span>Saved a distinctive call</span></div><time>July 28</time></div></div></div>
      <div class="sheet-actions"><button class="sheet-button pressable" data-action="share-profile" data-bird="${baseName}">${icon('share')} Share</button><button class="sheet-button primary pressable" data-action="chat-with-bird" data-bird="${baseName}">${icon('message')} Chat</button></div>
    `, `${displayName}'s Bird Friend profile`);
    if (hasDigitalAvatar) requestAnimationFrame(() => $('.profile-sheet-avatar-video', sheetBody)?.play().catch(() => {}));
  }

  function editProfileSheet(baseName) {
    const displayName = birdName(baseName);
    openSheet(`
      ${titleRow('Edit Bird Friend', 'This name will appear in arrival alerts and AI chat')}
      <form class="form-stack" id="profileEditForm" novalidate>
        <div class="field"><label for="birdNameInput">Name</label><input id="birdNameInput" data-field="bird-name" value="${escapeHtml(displayName)}" maxlength="18" autocomplete="off"><span class="field-error" data-error="bird-name"></span></div>
        <div class="field"><label for="birdNoteInput">How you describe this bird</label><input id="birdNoteInput" value="${escapeHtml(birdNote(baseName))}" maxlength="48" autocomplete="off"></div>
        <input type="hidden" id="birdBaseName" value="${escapeHtml(baseName)}">
      </form>
      <div class="inline-service-error" id="profileSaveError" role="alert"></div>
      <div class="sheet-section"><p>Renaming a bird will not change AI species identification. You can separate incorrectly merged visits from the visit history.</p></div>
      <div class="sheet-actions"><button class="sheet-button pressable" data-action="profile" data-bird="${baseName}">Cancel</button><button class="sheet-button primary pressable" id="saveProfileButton" data-action="save-profile" disabled>Save Changes</button></div>
    `, 'Edit Bird Friend');
  }

  function speciesSheet(name) {
    const species = speciesData[name] || speciesData['American Goldfinch'];
    const unlockEvent = species.unlockEvent || `First identified and confirmed by Backyard Feeder on ${species.unlocked}. You have recorded ${species.visits} visits so far.`;
    openSheet(`
      ${titleRow(name, `${species.latin} · Unlocked`)}
      <div class="sheet-species-hero"><span class="sheet-species-portrait ${species.className}" role="img" aria-label="${escapeHtml(name)}"></span></div>
      <div class="sheet-section"><h3>Traits and behavior</h3><p>${escapeHtml(species.feature)}. It ${escapeHtml(species.habit)} and mainly eats ${escapeHtml(species.food)}.</p></div>
      ${species.note ? `<div class="species-context-note"><strong>Color mutation</strong><span>${escapeHtml(species.note)}</span></div>` : ''}
      <div class="sheet-section"><h3>Field notes</h3><div class="trait-grid"><div class="trait"><b>${escapeHtml(species.activity)}</b><span>Active time</span></div><div class="trait"><b>${escapeHtml(species.foodLabel || species.food)}</b><span>Favorite foods</span></div><div class="trait"><b>${species.visits}</b><span>Total visits</span></div></div></div>
      <div class="sheet-section"><h3>Unlock event</h3><p>${escapeHtml(unlockEvent)}</p></div>
    `, `${name} field guide`);
  }

  function friendPickerSheet() {
    const availableFriends = ['Pearl', 'Ruby', 'Pip', 'Sunny', ...(app.state.unknownConfirmed ? ['Juniper'] : [])];
    const selectedFriend = activeFriendId();
    const options = availableFriends.map((friendId) => {
      const friend = birdData[friendId];
      const selected = friendId === selectedFriend;
      const avatarClass = friendId === 'Pearl' ? 'species-lutino-field-guide' : friend.className;
      return `<button class="friend-picker-option pressable ${selected ? 'is-selected' : ''}" data-action="select-friend" data-bird="${friendId}" role="radio" aria-checked="${selected}">
        <span class="friend-picker-avatar ${avatarClass}" role="img" aria-label="${escapeHtml(birdName(friendId))}"></span>
        <span class="friend-picker-copy"><b>${escapeHtml(birdName(friendId))}</b><span>${escapeHtml(friend.species)} · ${friend.visits} visits</span><em>“${escapeHtml(birdNote(friendId))}”</em></span>
        <span class="friend-picker-check">${icon('check')}</span>
      </button>`;
    }).join('');
    openSheet(`
      ${titleRow('Choose a Bird Friend', 'Each friend keeps a separate conversation')}
      <div class="friend-picker-list" role="radiogroup" aria-label="Bird Friends">${options}</div>
    `, 'Choose a Bird Friend');
  }

  function shareSheet(type = 'highlight', baseName = 'Sunny') {
    const displayName = birdName(baseName);
    const isHighlight = type === 'highlight';
    const bird = birdData[baseName] || birdData.Sunny;
    app.sharePayload = {
      title: isHighlight ? "Today's Joy Friends Highlight" : `${displayName}'s Joy Friends Profile`,
      text: isHighlight ? `${birdName('Sunny')} stopped by today!` : `Meet my Bird Friend ${displayName}: ${birdNote(baseName)}.`,
    };
    openSheet(`
      ${titleRow(isHighlight ? "Share today's highlight" : `Share ${displayName}'s profile`, 'Choose how to share')}
      ${isHighlight ? '<div class="sheet-hero"><img src="./assets/goldfinch-feeder-live.jpg" alt="Sunny the American Goldfinch at the backyard feeder" width="1448" height="1086"></div>' : `<div class="sheet-species-hero"><span class="sheet-species-portrait ${bird.className}" role="img" aria-label="${escapeHtml(displayName)} profile share preview"></span></div>`}
      <div class="share-grid">
        <button class="share-option pressable" data-share="X"><span>𝕏</span>X</button>
        <button class="share-option pressable" data-share="Facebook"><span>f</span>Facebook</button>
        <button class="share-option pressable" data-share="More"><span>${icon('share')}</span>More</button>
      </div>
    `, 'Share');
  }

  function highlightSheet(autoplay = false) {
    openSheet(`
      ${titleRow("Today's Highlights", '3 moments edited by AI')}
      <div class="sheet-hero"><video id="highlightDetailVideo" src="./assets/sunny-morning-highlight.mp4" poster="./assets/goldfinch-feeder-live.jpg" preload="metadata" playsinline aria-label="Sunny's morning concert">Your browser does not support MP4 video.</video><button class="round-play small pressable" data-action="highlight-play" aria-label="Play Sunny's morning concert">${icon('play')}</button></div>
      <div class="sheet-section"><h3>${escapeHtml(birdName('Sunny'))}'s morning concert</h3><p id="highlightMeta">8:31 AM · 18 sec · AI edit</p><div class="progress-track" aria-label="Playback progress"><span id="highlightProgress" style="width:0%"></span></div></div>
      <div class="notice-list" style="margin-top:16px"><button class="notice-row pressable" data-action="highlight-select" data-title="The first song at the feeder" data-meta="8:29 AM · 12 sec · AI edit" aria-pressed="false"><span class="notice-icon">${icon('music')}</span><span><h4>The first song at the feeder</h4><p>0:12 · Distinctive call detected</p></span><time>8:29 AM</time></button><button class="notice-row pressable" data-action="highlight-select" data-title="Breakfast with Ruby" data-meta="8:34 AM · 21 sec · AI edit" aria-pressed="false"><span class="notice-icon">${icon('spark')}</span><span><h4>Breakfast with Ruby</h4><p>0:21 · Two Bird Friends together</p></span><time>8:34 AM</time></button></div>
      <button class="sheet-button primary pressable" style="width:100%" data-action="share-highlight">${icon('share')} Share</button>
    `, "Today's Highlights");
    const video = $('#highlightDetailVideo');
    bindHighlightVideo(video, {
      progress: $('#highlightProgress'),
      meta: $('#highlightMeta'),
    });
    if (autoplay) video.play().catch(() => showToast('This highlight could not be played'));
  }

  function formatHighlightTime(seconds) {
    const safeSeconds = Number.isFinite(seconds) ? Math.max(0, Math.round(seconds)) : 0;
    return `${Math.floor(safeSeconds / 60)}:${String(safeSeconds % 60).padStart(2, '0')}`;
  }

  function bindHighlightVideo(video, { progress = null, duration = null, meta = null } = {}) {
    if (!video || video.dataset.highlightBound === 'true') return;
    video.dataset.highlightBound = 'true';
    const container = video.closest('.highlight-media, .sheet-hero');
    const playButton = $('[data-action="highlight-play"]', container);
    const updateDuration = () => {
      if (!Number.isFinite(video.duration)) return;
      if (duration) duration.textContent = formatHighlightTime(video.duration);
      if (meta) meta.textContent = `8:31 AM · ${Math.round(video.duration)} sec · AI edit`;
    };
    const updateProgress = () => {
      if (!progress || !Number.isFinite(video.duration) || video.duration <= 0) return;
      progress.style.transition = 'none';
      progress.style.width = `${Math.min(100, (video.currentTime / video.duration) * 100)}%`;
    };
    video.addEventListener('loadedmetadata', updateDuration);
    video.addEventListener('timeupdate', updateProgress);
    video.addEventListener('play', () => {
      video.controls = true;
      if (playButton) playButton.hidden = true;
    });
    video.addEventListener('ended', () => {
      video.controls = false;
      if (playButton) playButton.hidden = false;
      if (progress) progress.style.width = '100%';
    });
    video.addEventListener('error', () => {
      if (playButton) playButton.hidden = false;
      showToast('This highlight could not be loaded');
    });
    if (video.readyState >= 1) updateDuration();
  }

  function notificationsSheet(activeCategory = 'friend') {
    const unreadCount = app.state.unread.length;
    const notices = {
      friend: `
        <button class="notice-row pressable" data-action="confirm"><span class="notice-icon">${icon('spark')}</span><span><h4>${app.state.unknownConfirmed ? 'Profile created' : 'A familiar visitor is back'}</h4><p>${app.state.unknownConfirmed ? `${escapeHtml(birdName('Juniper'))}'s past visits were merged.` : 'This bird may have visited 6 times. Please review the match.'}</p></span><time>Now</time></button>
        <button class="notice-row pressable" data-action="chat-with-bird" data-bird="Pearl"><span class="notice-icon">${icon('message')}</span><span><h4>${escapeHtml(birdName('Pearl'))} wants to say hi</h4><p>“That fresh millet was delicious. I hope it is here next time!”</p></span><time>8:36 AM</time></button>`,
      official: `<div class="notice-row"><span class="notice-icon">${icon('bell')}</span><span><h4>Heat advisory for backyard birds</h4><p>Keep fresh water available and place feeders in a shaded spot during peak heat.</p></span><time>Yesterday</time></div>`,
      order: `<button class="notice-row pressable" data-action="orders"><span class="notice-icon">${icon('order')}</span><span><h4>Your order is arriving today</h4><p>All-Season Songbird Blend is out for delivery with UPS.</p></span><time>7:10 AM</time></button>`,
    };
    openSheet(`
      ${titleRow('Notifications', unreadCount ? `${unreadCount} new · Today` : 'All caught up · Today')}
      <div class="notice-tabs" role="tablist" aria-label="Notification categories">
        <button class="pressable ${activeCategory === 'friend' ? 'is-selected' : ''}" data-action="notification-filter" data-notice-filter="friend" role="tab" aria-selected="${activeCategory === 'friend'}">AI Friends</button>
        <button class="pressable ${activeCategory === 'official' ? 'is-selected' : ''}" data-action="notification-filter" data-notice-filter="official" role="tab" aria-selected="${activeCategory === 'official'}">Official</button>
        <button class="pressable ${activeCategory === 'order' ? 'is-selected' : ''}" data-action="notification-filter" data-notice-filter="order" role="tab" aria-selected="${activeCategory === 'order'}">Orders</button>
      </div>
      <div class="notice-list">${notices[activeCategory] || notices.friend}</div>
    `, 'Notifications');
    app.state.unread = [];
    saveState();
    updateBadges();
  }

  function productDetailSheet(productId) {
    const item = catalog[productId];
    if (!item) return;
    const selectedVariant = getVariant(productId, app.productSelections[productId]);
    app.productSelections[productId] = selectedVariant.id;
    const variants = item.variants.map((variant) => {
      const selected = variant.id === selectedVariant.id;
      return `<button class="variant-option pressable ${selected ? 'is-selected' : ''}" data-action="product-variant" data-id="${productId}" data-variant="${variant.id}" role="radio" aria-checked="${selected}"><b>${escapeHtml(variant.label)}</b><small>${formatMoney(variant.price)}</small></button>`;
    }).join('');
    const highlights = item.highlights.map((highlight) => `<li>${icon('check')}<span>${escapeHtml(highlight)}</span></li>`).join('');
    const specs = item.specs.map(([label, value]) => `<div><span>${escapeHtml(label)}</span><b>${escapeHtml(value)}</b></div>`).join('');
    const savings = selectedVariant.compareAt ? Math.round((1 - selectedVariant.price / selectedVariant.compareAt) * 100) : 0;
    const detailImage = getProductImage(item, selectedVariant);
    openSheet(`
      ${titleRow('Product Details', `${item.category} · Sold by Joy Friends`)}
      <div class="product-detail-visual ${escapeHtml(item.art || '')}">${item.badge ? `<span class="product-detail-badge">${escapeHtml(item.badge)}</span>` : ''}<img id="productDetailImage" src="${escapeHtml(detailImage.src)}" alt="${escapeHtml(detailImage.alt)}" width="1024" height="1024" decoding="async"></div>
      <div class="product-detail-heading">
        <span class="product-detail-brand">${escapeHtml(item.brand)}</span>
        <h2>${escapeHtml(item.name)}</h2>
        <button class="product-rating-detail pressable" data-action="review-jump" aria-label="Rated ${item.rating} out of 5 from ${item.reviews} verified ratings">${icon('star')}<b>${item.rating}</b><span>${item.reviews} verified ratings</span><svg class="chevron"><use href="#i-chevron"></use></svg></button>
        <div class="product-detail-price"><strong id="productDetailPrice">${formatMoney(selectedVariant.price)}</strong><s id="productDetailCompareAt" ${selectedVariant.compareAt ? '' : 'hidden'}>${selectedVariant.compareAt ? formatMoney(selectedVariant.compareAt) : ''}</s><span id="productDetailSavings" ${savings ? '' : 'hidden'}>Save ${savings}%</span></div>
        <p class="product-bought">${escapeHtml(item.bought)}</p>
      </div>
      <section class="product-option-section" aria-labelledby="productOptionTitle"><div class="product-section-title"><h3 id="productOptionTitle">${item.category === 'Photography' ? 'Configuration' : `Choose ${item.variants.length > 1 ? 'an option' : 'your kit'}`}</h3><span id="productStockCopy">${escapeHtml(selectedVariant.stock)}</span></div><div class="variant-options" role="radiogroup" aria-label="${escapeHtml(item.name)} options">${variants}</div></section>
      <div class="product-match-note">${icon('spark')}<div><b>Recommended for your backyard</b><span>${escapeHtml(item.match)}</span></div></div>
      <div class="fulfillment-list">
        <div>${icon('truck')}<span><b id="productDeliveryCopy">${escapeHtml(item.delivery)}</b><small>${item.digital ? 'Added to your Joy Friends account' : 'Order within 4 hr 18 min'}</small></span></div>
        <div>${icon('return')}<span><b>${escapeHtml(item.returnPolicy)}</b><small>${item.digital ? 'Review terms before purchase' : 'Return from your Orders page'}</small></span></div>
        <div>${icon('shield')}<span><b>Secure checkout</b><small>${item.digital ? 'Apple in-app purchase required on iOS' : 'Apple Pay, cards, and PayPal'}</small></span></div>
      </div>
      <section class="product-copy-section"><h3>Why it belongs in your backyard</h3><p>${escapeHtml(item.description)}</p><ul>${highlights}</ul></section>
      <section class="product-copy-section"><h3>Details</h3><div class="product-spec-grid">${specs}</div></section>
      <section class="product-review-section" id="productReviews"><div class="product-review-head"><div><h3>Ratings & reviews</h3><p>From verified purchases</p></div><strong>${item.rating}<small>/ 5</small></strong></div><article><span>${icon('star')} ${item.rating} · Verified Purchase</span><h4>${escapeHtml(item.reviewTitle)}</h4><p>${escapeHtml(item.reviewCopy)}</p><small>Early customer · United States</small></article></section>
      <div class="product-detail-actions"><button class="sheet-button primary pressable" id="productAddButton" data-action="${item.digital ? 'digital-purchase' : 'add-cart'}" data-id="${productId}" data-variant="${selectedVariant.id}">${item.digital ? 'Get' : 'Add to Cart'} · <span>${formatMoney(selectedVariant.price)}</span></button></div>
    `, `${item.name} product details`, { allowTabNavigation: true });
  }

  function selectProductVariant(productId, variantId) {
    const item = catalog[productId];
    const variant = getVariant(productId, variantId);
    if (!item || !variant) return;
    app.productSelections[productId] = variant.id;
    $$('.variant-option', sheetBody).forEach((option) => {
      const selected = option.dataset.variant === variant.id;
      option.classList.toggle('is-selected', selected);
      option.setAttribute('aria-checked', String(selected));
    });
    const compareAt = $('#productDetailCompareAt');
    const savings = $('#productDetailSavings');
    const savingsValue = variant.compareAt ? Math.round((1 - variant.price / variant.compareAt) * 100) : 0;
    $('#productDetailPrice').textContent = formatMoney(variant.price);
    compareAt.textContent = variant.compareAt ? formatMoney(variant.compareAt) : '';
    compareAt.hidden = !variant.compareAt;
    savings.textContent = savingsValue ? `Save ${savingsValue}%` : '';
    savings.hidden = !savingsValue;
    $('#productStockCopy').textContent = variant.stock;
    const productImage = $('#productDetailImage');
    const nextImage = getProductImage(item, variant);
    if (productImage && productImage.getAttribute('src') !== nextImage.src) {
      const finishImageChange = () => productImage.classList.remove('is-changing');
      productImage.classList.add('is-changing');
      productImage.addEventListener('load', finishImageChange, { once: true });
      productImage.src = nextImage.src;
      productImage.alt = nextImage.alt;
      if (productImage.complete) requestAnimationFrame(finishImageChange);
    }
    const addButton = $('#productAddButton');
    addButton.dataset.variant = variant.id;
    addButton.innerHTML = `${item.digital ? 'Get' : 'Add to Cart'} · <span>${formatMoney(variant.price)}</span>`;
    haptic(5);
  }

  function cartSheet() {
    const entries = Object.entries(app.state.cart).map(([lineKey, quantity]) => resolveCartLine(lineKey, quantity)).filter((line) => line && line.quantity > 0);
    if (!entries.length) {
      openSheet(`${titleRow('Cart', 'No items yet')}<div class="empty-state"><span>${icon('cart')}</span><h3>Your cart is empty</h3><p>We recommend food and gear based on the species that visit your feeder.</p></div><button class="sheet-button primary pressable" style="width:100%" data-action="go-shop">Browse the Shop</button>`, 'Cart');
      return;
    }
    const lines = entries.map(({ lineKey, item, variant, quantity }) => {
      const cartImage = getProductImage(item, variant);
      return `<div class="cart-line"><button class="cart-thumb pressable" data-action="product-detail" data-id="${lineKey.split(':')[0]}" data-variant="${variant.id}" aria-label="View ${escapeHtml(item.name)} details"><img src="${escapeHtml(cartImage.src)}" alt="" width="1024" height="1024" loading="lazy" decoding="async"></button><div><h4>${escapeHtml(item.name)}</h4><p>${escapeHtml(variant.label)} · ${escapeHtml(item.category)}</p><strong>${formatMoney(variant.price * quantity)}</strong></div><div class="quantity-stepper" aria-label="Quantity for ${escapeHtml(item.name)}, ${escapeHtml(variant.label)}"><button class="pressable" data-action="cart-change" data-id="${lineKey}" data-delta="-1" aria-label="Decrease quantity">−</button><span>${quantity}</span><button class="pressable" data-action="cart-change" data-id="${lineKey}" data-delta="1" aria-label="Increase quantity">＋</button></div></div>`;
    }).join('');
    const physicalItems = entries.some(({ item }) => !item.digital);
    openSheet(`
      ${titleRow('Cart', `${cartCount()} ${cartCount() === 1 ? 'item' : 'items'}`)}
      <div>${lines}</div>
      <div class="sheet-section"><div class="setting-row"><div><b>${physicalItems ? 'Delivery' : 'Digital delivery'}</b><small>${physicalItems ? 'Physical items arrive starting Wednesday, Aug 12' : 'Available after purchase'}</small></div><strong>${physicalItems ? 'Free' : 'Instant'}</strong></div></div>
      <div class="checkout-total"><span>Subtotal</span><strong>${formatMoney(cartTotal())}</strong></div>
      <div class="sheet-actions"><button class="sheet-button pressable" data-action="go-shop">Keep Shopping</button><button class="sheet-button primary pressable" data-action="checkout">Checkout</button></div>
    `, 'Cart');
  }

  function checkoutSheet() {
    if (!cartCount()) return cartSheet();
    app.checkoutPayment = 'apple-pay';
    app.checkoutIdempotencyKey = createIdempotencyKey('checkout');
    const profile = app.checkoutProfile;
    openSheet(`
      ${titleRow('Checkout', `${cartCount()} ${cartCount() === 1 ? 'item' : 'items'} · Free delivery`)}
      <form class="form-stack" id="checkoutForm" novalidate>
        <div class="field"><label for="recipientInput">Full name</label><input id="recipientInput" data-field="recipient" value="${escapeHtml(profile.recipient)}" autocomplete="name"><span class="field-error" data-error="recipient"></span></div>
        <div class="field"><label for="phoneInput">Phone number</label><input id="phoneInput" data-field="phone" value="${escapeHtml(profile.phone)}" inputmode="tel" autocomplete="tel"><span class="field-error" data-error="phone"></span></div>
        <div class="field"><label for="addressInput">Shipping address</label><input id="addressInput" data-field="address" value="${escapeHtml(profile.address)}" autocomplete="street-address"><span class="field-error" data-error="address"></span></div>
      </form>
      <div class="sheet-section"><h3>Payment method</h3><div class="choice-list" role="radiogroup" aria-label="Payment method"><button class="choice-row is-selected pressable" data-action="payment" data-payment="apple-pay" role="radio" aria-checked="true"><span class="apple-mark"></span><span><b>Apple Pay</b><small>Fast and secure</small></span><i></i></button><button class="choice-row pressable" data-action="payment" data-payment="card" role="radio" aria-checked="false"><span>••••</span><span><b>Credit or debit card</b><small>Secure payment partner</small></span><i></i></button><button class="choice-row pressable" data-action="payment" data-payment="paypal" role="radio" aria-checked="false"><span class="paypal-mark">P</span><span><b>PayPal</b><small>Pay with your PayPal account</small></span><i></i></button></div></div>
      <div class="secure-payment-note" id="securePaymentNote" hidden role="status">Card details open in our PCI-compliant payment partner. Joy Friends never sees or stores your card number.</div>
      <div class="checkout-total"><span>Total</span><strong>${formatMoney(cartTotal())}</strong></div>
      <div class="inline-service-error checkout-service-error" id="checkoutError" role="alert"></div>
      <button class="sheet-button apple-pay-button pressable full-width-button" id="submitOrderButton" data-action="submit-order"> Pay ${formatMoney(cartTotal())}</button>
    `, 'Checkout');
  }

  function orderSuccessSheet(order) {
    openSheet(`
      ${titleRow('Order Confirmed', `Order ${order.id}`)}
      <div class="empty-state"><span>${icon('check')}</span><h3>Your bird supplies are being prepared</h3><p>Estimated delivery is Wednesday, Aug 12. We will send shipping updates in Notifications.</p></div>
      <div class="sheet-actions"><button class="sheet-button pressable" data-action="go-home">Back to Home</button><button class="sheet-button primary pressable" data-action="orders">Track Order</button></div>
    `, 'Order confirmed');
    haptic([12, 35, 16]);
  }

  function orderSheet() {
    const order = app.state.orders[app.state.orders.length - 1];
    if (!order) {
      openSheet(`${titleRow('Orders', 'No orders yet')}<div class="empty-state"><span>${icon('order')}</span><h3>No orders yet</h3><p>Bird food, cameras, and digital accessories you purchase will appear here.</p></div>`, 'Orders');
      return;
    }
    const isNew = order.status === 'ordered';
    openSheet(`
      ${titleRow('Order Details', `Order ${order.id}`)}
      <div class="notice-row"><span class="notice-icon">${icon('seed')}</span><span><h4>${isNew ? 'Your recent purchase' : 'All-Season Songbird Blend'}</h4><p>${order.items || 1} ${(order.items || 1) === 1 ? 'item' : 'items'} · ${formatMoney(order.amount)} paid</p></span><strong>${isNew ? 'Processing' : 'In transit'}</strong></div>
      <div class="order-track"><div class="track-stop done"><i></i><span>Placed</span></div><div class="track-stop ${isNew ? 'current' : 'done'}"><i></i><span>Shipped</span></div><div class="track-stop ${isNew ? '' : 'current'}"><i></i><span>In transit</span></div><div class="track-stop"><i></i><span>Delivered</span></div></div>
      <div class="sheet-section"><h3>Latest update</h3><div class="timeline"><div class="timeline-row"><i></i><div><b>${isNew ? 'We are preparing your order' : 'Arrived at the UPS facility in Boston'}</b><span>${isNew ? 'Ships within 1 business day' : 'Moving to your local delivery center'}</span></div><time>${isNew ? 'Now' : '8:16 AM'}</time></div><div class="timeline-row"><i></i><div><b>Order placed</b><span>Payment approved</span></div><time>${order.createdAt}</time></div></div></div>
    `, 'Order tracking');
  }

  function toggleMarkup(key, label, detail) {
    const on = Boolean(app.state.settings[key]);
    return `<div class="setting-row"><div><b>${label}</b><small>${detail}</small></div><button class="toggle ${on ? 'is-on' : ''} pressable" data-setting="${key}" aria-label="${label}" aria-pressed="${on}"><span></span></button></div>`;
  }

  function settingsSheet() {
    const appearance = app.state.settings.appearance;
    openSheet(`
      ${titleRow('Settings', 'App preferences')}
      <div class="sheet-section"><h3>Appearance</h3><p>Choose how Joy Friends looks on this device. It never changes automatically.</p><div class="appearance-picker" role="radiogroup" aria-label="Appearance"><button class="appearance-option pressable ${appearance === 'light' ? 'is-selected' : ''}" data-action="set-appearance" data-appearance="light" role="radio" aria-checked="${appearance === 'light'}"><span class="appearance-icon">${icon('sun')}</span><span><b>Light</b><small>Bright and airy</small></span><i>${appearance === 'light' ? icon('check') : ''}</i></button><button class="appearance-option pressable ${appearance === 'dark' ? 'is-selected' : ''}" data-action="set-appearance" data-appearance="dark" role="radio" aria-checked="${appearance === 'dark'}"><span class="appearance-icon">${icon('moon')}</span><span><b>Dark</b><small>Comfortable at night</small></span><i>${appearance === 'dark' ? icon('check') : ''}</i></button></div></div>
      <div class="sheet-section"><h3>Notifications</h3><div class="setting-list">${toggleMarkup('arrival', 'Bird arrival alerts', 'Frequent visitors are shown by name')}${toggleMarkup('aiMessages', 'AI Friends messages', 'Up to 3 proactive messages per day')}${toggleMarkup('orders', 'Order updates', 'Shipping and delivery notifications')}</div></div>
      <div class="sheet-section"><h3>Experience</h3><div class="setting-list">${toggleMarkup('haptics', 'Sounds and haptics', 'Subtle feedback for important actions')}</div></div>
      <div class="sheet-section"><h3>Privacy</h3><p>Camera footage is analyzed privately by default. You always choose what to share before anything leaves the app.</p></div>
    `, 'Settings');
  }

  function membershipSheet() {
    openSheet(`
      ${titleRow('JOY+ Membership', 'Explorer Plan · Renews May 18, 2027')}
      <div class="plan-card"><span class="tiny-label">CURRENT PLAN</span><h3>Explorer</h3><p>Remember every backyard visitor.</p><div class="plan-stats"><div><b>18.6 GB</b><span>Data remaining</span></div><div><b>${app.state.unknownConfirmed ? '5' : '4'} / 5</b><span>Bird Friend profiles</span></div><div><b>Unlimited</b><span>AI chats</span></div></div></div>
      <div class="sheet-section"><h3>Monthly data</h3><div class="setting-list"><div class="setting-row"><div><b>Video and live view</b><small>11.4 GB of 30 GB used</small><div class="progress-track"><span style="width:38%"></span></div></div><strong>38%</strong></div></div></div>
      <div class="sheet-section"><h3>Your services</h3><div class="trait-grid"><div class="trait"><b>5</b><span>Bird Friend profiles</span></div><div class="trait"><b>1080p</b><span>Live view</span></div><div class="trait"><b>Active</b><span>AI Friends</span></div></div></div>
    `, 'Membership');
  }

  function deviceSettingsSheet() {
    const settings = app.state.settings;
    openSheet(`
      ${titleRow('Backyard Feeder', 'Online · Synced just now')}
      <div class="plan-card"><span class="tiny-label">JOY LENS · ONLINE</span><h3>Strong connection</h3><p>72% Wi-Fi · 82% battery · Storage available</p><div class="plan-stats"><div><b>${app.state.device.format}</b><span>Video format</span></div><div><b>30 fps</b><span>Frame rate</span></div><div><b>9:16</b><span>Highlight ratio</span></div></div></div>
      <div class="sheet-section"><h3>Capture settings</h3><div class="setting-list"><button class="setting-row pressable" style="width:100%;text-align:left" data-action="cycle-format"><div><b>Video format</b><small>Balance image quality and storage</small></div><span>${app.state.device.format} ›</span></button><div class="setting-row"><div><b>Night capture</b><small>Automatically enhance low-light video</small></div><button class="toggle ${settings.nightVision ? 'is-on' : ''} pressable" data-setting="nightVision" aria-label="Night capture" aria-pressed="${settings.nightVision}"><span></span></button></div><div class="setting-row"><div><b>Record ambient sound</b><small>Used for bird-call identification</small></div><button class="toggle ${settings.ambientSound ? 'is-on' : ''} pressable" data-setting="ambientSound" aria-label="Record ambient sound" aria-pressed="${settings.ambientSound}"><span></span></button></div></div></div>
      <div class="sheet-section"><h3>AI Highlights</h3><div class="setting-list"><button class="setting-row pressable" style="width:100%;text-align:left" data-action="cycle-duration"><div><b>Clip length</b><small>Target length for each highlight</small></div><span>${app.state.device.highlightDuration} ›</span></button><button class="setting-row pressable" style="width:100%;text-align:left" data-action="cycle-daily"><div><b>Highlights per day</b><small>Control how many clips AI creates</small></div><span>Up to ${app.state.device.dailyHighlights} ›</span></button></div></div>
      <button class="sheet-button primary pressable" style="width:100%" data-action="live">Open Live View</button>
    `, 'Device settings');
  }

  function setLiveConnectionState(state, message) {
    const messageElement = $('#liveStateMessage');
    const retryButton = $('[data-action="retry-live"]', liveState);
    liveState.classList.toggle('is-error', state === 'error');
    liveState.classList.remove('is-connecting');
    liveState.hidden = state !== 'error';
    if (messageElement) messageElement.textContent = message;
    if (retryButton) retryButton.hidden = state !== 'error';
    liveOverlay.setAttribute('aria-busy', String(state === 'connecting'));
  }

  async function connectLive() {
    if (app.busy.live) return;
    app.liveAbortController?.abort();
    app.liveAbortController = new AbortController();
    app.busy.live = true;
    setLiveConnectionState('connecting', '');
    try {
      const session = await services.live.open({ deviceId: 'backyard-feeder' }, { signal: app.liveAbortController.signal });
      const hasRemoteVideo = session.streamUrl && ['hls', 'mp4'].includes(session.streamType);
      liveVideo.classList.remove('is-playing');
      liveVideo.controls = false;
      liveVideo.loop = !hasRemoteVideo || session.streamType === 'mp4';
      liveVideo.muted = true;
      liveVideo.src = hasRemoteVideo ? session.streamUrl : demoLiveVideoUrl;
      liveVideo.hidden = false;
      await liveVideo.play();
      liveVideo.muted = !app.state.device.sound;
      requestAnimationFrame(() => liveVideo.classList.add('is-playing'));
      setLiveConnectionState('connected', '');
      updateConnectionStatus();
    } catch (error) {
      if (error?.name !== 'AbortError') {
        liveVideo.pause();
        liveVideo.classList.remove('is-playing');
        liveVideo.hidden = true;
        liveVideo.removeAttribute('src');
        liveVideo.load();
        setLiveConnectionState('error', userFacingError(error, 'Live view is unavailable. Check the feeder and try again.'));
        showConnectionIssue('Live view is unavailable. Saved app data is still available.');
      }
    } finally {
      app.busy.live = false;
    }
  }

  function openLive() {
    if (app.sheetOpen) closeSheet({ skipFocus: true });
    app.lastFocus = document.activeElement;
    liveOverlay.hidden = false;
    setBackgroundInert(true);
    requestAnimationFrame(() => liveOverlay.classList.add('is-open'));
    setTimeout(() => $('[data-action="close-live"]', liveOverlay)?.focus(), 260);
    haptic([7, 35, 7]);
    connectLive();
  }

  function closeLive() {
    app.liveAbortController?.abort();
    app.busy.live = false;
    liveVideo.pause();
    liveVideo.classList.remove('is-playing');
    liveVideo.controls = false;
    liveVideo.removeAttribute('src');
    liveVideo.load();
    liveVideo.hidden = true;
    liveOverlay.classList.remove('is-open');
    setBackgroundInert(false);
    setTimeout(() => {
      liveOverlay.hidden = true;
      if (app.lastFocus instanceof HTMLElement) app.lastFocus.focus({ preventScroll: true });
    }, 320);
  }


  function appendMessage(message) {
    const wrapper = document.createElement('div');
    wrapper.className = `message ${message.from === 'user' ? 'user-message' : 'friend-message'}`;
    if (message.from === 'friend') {
      const avatar = document.createElement('span');
      avatar.className = 'chat-avatar';
      applyBirdVisualClass(avatar, activeFriendId());
      wrapper.append(avatar);
    }
    const bubble = document.createElement('p');
    bubble.textContent = message.text;
    wrapper.append(bubble);
    $('#messages').append(wrapper);
  }

  function renderChat() {
    $('#messages').innerHTML = '';
    activeFriendChat().forEach(appendMessage);
    requestAnimationFrame(() => $('#messages').scrollTo({ top: $('#messages').scrollHeight }));
  }

  function addMessage(text, from = 'user', friendId = activeFriendId()) {
    const message = { from, text };
    const chat = activeFriendChat(friendId);
    chat.push(message);
    if (friendId === 'Pearl') app.state.chat = [...chat];
    saveState();
    if (friendId === activeFriendId()) {
      appendMessage(message);
      $('#messages').scrollTo({ top: $('#messages').scrollHeight, behavior: 'smooth' });
    }
  }

  function setChatBusy(busy) {
    app.busy.chat = busy;
    const form = $('#chatForm');
    const input = $('#chatInput');
    const button = $('.send-button', form);
    form.setAttribute('aria-busy', String(busy));
    input.disabled = busy;
    button.disabled = busy;
    button.classList.toggle('loading-button', busy);
  }

  function appendTypingIndicator() {
    const friendId = activeFriendId();
    const wrapper = document.createElement('div');
    wrapper.className = 'message friend-message typing-message';
    wrapper.id = 'typingMessage';
    wrapper.setAttribute('aria-label', `${birdName(friendId)} is replying`);
    const avatar = document.createElement('span');
    avatar.className = 'chat-avatar';
    applyBirdVisualClass(avatar, friendId);
    const bubble = document.createElement('p');
    bubble.innerHTML = '<i></i><i></i><i></i>';
    wrapper.append(avatar, bubble);
    $('#messages').append(wrapper);
    $('#messages').scrollTo({ top: $('#messages').scrollHeight, behavior: 'smooth' });
  }

  function appendChatError(message) {
    const wrapper = document.createElement('div');
    wrapper.className = 'message chat-error';
    wrapper.setAttribute('role', 'alert');
    const copy = document.createElement('p');
    copy.textContent = message;
    const retry = document.createElement('button');
    retry.type = 'button';
    retry.className = 'text-button pressable';
    retry.dataset.action = 'retry-chat';
    retry.textContent = 'Try again';
    wrapper.append(copy, retry);
    $('#messages').append(wrapper);
    $('#messages').scrollTo({ top: $('#messages').scrollHeight, behavior: 'smooth' });
  }

  async function handleChat(text, { retry = false } = {}) {
    const clean = text.trim();
    if (!clean || app.busy.chat) return;
    const friendId = activeFriendId();
    if (!retry) {
      addMessage(clean, 'user', friendId);
      $('#chatInput').value = '';
      app.lastChatInput = clean;
    }
    app.chatAbortController?.abort();
    app.chatAbortController = new AbortController();
    const requestToken = createIdempotencyKey('chat');
    app.activeChatRequest = requestToken;
    setChatBusy(true);
    appendTypingIndicator();
    try {
      const response = await services.chat.reply({
        birdId: friendId.toLowerCase(),
        profile: friendPromptProfile(friendId),
        message: clean,
        recentMessages: activeFriendChat(friendId),
      }, { signal: app.chatAbortController.signal });
      if (app.activeChatRequest !== requestToken) return;
      $('#typingMessage')?.remove();
      addMessage(response.message, 'friend', friendId);
      updateConnectionStatus();
    } catch (error) {
      if (app.activeChatRequest !== requestToken) return;
      $('#typingMessage')?.remove();
      if (error?.name !== 'AbortError') {
        appendChatError(userFacingError(error, `${birdName(friendId)} could not reply. Please try again.`));
        showConnectionIssue('AI Friends is temporarily unavailable.');
      }
    } finally {
      if (app.activeChatRequest === requestToken) {
        app.activeChatRequest = '';
        setChatBusy(false);
        $('#chatInput').focus({ preventScroll: true });
      }
    }
  }

  function validateCheckout() {
    const fields = {
      recipient: $('#recipientInput'), phone: $('#phoneInput'), address: $('#addressInput'),
    };
    const errors = {
      recipient: fields.recipient.value.trim().split(/\s+/).length >= 2 ? '' : 'Enter a first and last name',
      phone: /^1?\d{10}$/.test(fields.phone.value.replace(/\D/g, '')) ? '' : 'Enter a valid 10-digit U.S. phone number',
      address: fields.address.value.trim().length >= 12 && /\b\d{5}(?:-\d{4})?\b/.test(fields.address.value) ? '' : 'Include street, city, state, and ZIP code',
    };
    Object.entries(errors).forEach(([key, message]) => {
      fields[key].setAttribute('aria-invalid', String(Boolean(message)));
      $(`[data-error="${key}"]`).textContent = message;
    });
    const firstInvalid = Object.keys(errors).find((key) => errors[key]);
    if (firstInvalid) fields[firstInvalid].focus();
    return !firstInvalid;
  }

  async function handleShare(targetName) {
    const shareData = { ...(app.sharePayload || { title: 'Joy Friends', text: `${birdName('Pearl')} stopped by today!` }), url: location.href };
    if (targetName === 'More') {
      try {
        const canUseNativeShare = Boolean(navigator.share) && location.protocol === 'https:' && matchMedia('(pointer: coarse)').matches;
        if (canUseNativeShare) {
          await navigator.share(shareData);
          closeSheet();
          return;
        }
        if (navigator.clipboard?.writeText) await navigator.clipboard.writeText(`${shareData.text} ${shareData.url}`);
        else {
          const field = document.createElement('textarea');
          field.value = `${shareData.text} ${shareData.url}`;
          field.style.position = 'fixed';
          field.style.opacity = '0';
          document.body.append(field);
          field.select();
          document.execCommand('copy');
          field.remove();
        }
        closeSheet();
        showToast('Share link copied');
      } catch (error) {
        if (error?.name !== 'AbortError') showToast('Sharing is unavailable right now');
      }
      return;
    }
    const url = targetName === 'X'
      ? `https://x.com/intent/post?text=${encodeURIComponent(`${shareData.text} ${shareData.url}`)}`
      : `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareData.url)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
    closeSheet();
  }

  async function updateToggle(toggle) {
    if (toggle.disabled) return;
    const key = toggle.dataset.setting;
    const previous = Boolean(app.state.settings[key]);
    const next = !previous;
    toggle.disabled = true;
    toggle.setAttribute('aria-busy', 'true');
    toggle.classList.toggle('is-on', next);
    toggle.setAttribute('aria-pressed', String(next));
    app.mutationAbortController?.abort();
    app.mutationAbortController = new AbortController();
    try {
      const service = ['nightVision', 'ambientSound'].includes(key) ? services.device : services.preferences;
      await service.update({ [key]: next }, { signal: app.mutationAbortController.signal });
      app.state.settings[key] = next;
      saveState();
      updateConnectionStatus();
      haptic(5);
    } catch (error) {
      toggle.classList.toggle('is-on', previous);
      toggle.setAttribute('aria-pressed', String(previous));
      if (error?.name !== 'AbortError') {
        showToast(`${userFacingError(error, 'This setting could not be saved.')} Try again.`);
        showConnectionIssue('A setting could not be synced.');
      }
    } finally {
      if (toggle.isConnected) {
        toggle.disabled = false;
        toggle.setAttribute('aria-busy', 'false');
      }
    }
  }

  async function updateAppearance(control) {
    const next = control.dataset.appearance;
    if (!['light', 'dark'].includes(next) || next === app.state.settings.appearance) return;
    const previous = app.state.settings.appearance;
    const syncControls = () => {
      $$('.appearance-option', sheetBody).forEach((option) => {
        const selected = option.dataset.appearance === app.state.settings.appearance;
        option.classList.toggle('is-selected', selected);
        option.setAttribute('aria-checked', String(selected));
        const check = $('i', option);
        if (check) check.innerHTML = selected ? icon('check') : '';
      });
    };
    app.state.settings.appearance = next;
    applyAppearance(next, true);
    saveState();
    syncControls();
    haptic(5);
    try {
      await services.preferences.update({ appearance: next });
      updateConnectionStatus();
    } catch (error) {
      app.state.settings.appearance = previous;
      applyAppearance(previous, true);
      saveState();
      syncControls();
      if (error?.name !== 'AbortError') {
        showToast(`${userFacingError(error, 'Appearance could not be saved.')} Try again.`);
        showConnectionIssue('Appearance could not be synced.');
      }
    }
  }

  async function updateDeviceValue(key, value, target) {
    if (target.disabled) return;
    target.disabled = true;
    target.setAttribute('aria-busy', 'true');
    app.mutationAbortController?.abort();
    app.mutationAbortController = new AbortController();
    try {
      await services.device.update({ [key]: value }, { signal: app.mutationAbortController.signal });
      app.state.device[key] = value;
      saveState();
      updateConnectionStatus();
      deviceSettingsSheet();
    } catch (error) {
      if (error?.name !== 'AbortError') {
        showToast(`${userFacingError(error, 'Device settings could not be saved.')} Try again.`);
        showConnectionIssue('Backyard Feeder settings could not be synced.');
      }
    } finally {
      if (target.isConnected) {
        target.disabled = false;
        target.setAttribute('aria-busy', 'false');
      }
    }
  }

  async function handleAction(action, target) {
    switch (action) {
      case 'live': openLive(); break;
      case 'retry-live': connectLive(); break;
      case 'close-live': closeLive(); break;
      case 'live-sound':
        app.state.device.sound = !app.state.device.sound;
        saveState();
        liveVideo.muted = !app.state.device.sound;
        target.querySelector('small').textContent = app.state.device.sound ? 'Ambient sound' : 'Muted';
        showToast(app.state.device.sound ? 'Ambient sound on' : 'Live audio muted');
        break;
      case 'notifications': notificationsSheet(); break;
      case 'confirm': {
        const replacing = app.sheetOpen;
        if (replacing) { closeSheet({ skipFocus: true }); setTimeout(confirmationSheet, 380); }
        else confirmationSheet();
        break;
      }
      case 'profile': {
        const baseName = target.dataset.bird || 'Sunny';
        if (!liveOverlay.hidden) { closeLive(); setTimeout(() => profileSheet(baseName), 340); }
        else profileSheet(baseName);
        break;
      }
      case 'edit-profile': editProfileSheet(target.dataset.bird || 'Sunny'); break;
      case 'save-profile': {
        const input = $('#birdNameInput');
        const baseName = $('#birdBaseName').value;
        const value = input.value.trim();
        const error = $('[data-error="bird-name"]');
        if (!value) { input.setAttribute('aria-invalid', 'true'); error.textContent = 'Enter a name'; input.focus(); break; }
        if (value.length > 18) { input.setAttribute('aria-invalid', 'true'); error.textContent = 'Use 18 characters or fewer'; input.focus(); break; }
        const note = $('#birdNoteInput').value.trim() || birdData[baseName]?.quote || '';
        const serviceError = $('#profileSaveError');
        serviceError.textContent = '';
        target.disabled = true;
        target.classList.add('loading-button');
        target.setAttribute('aria-busy', 'true');
        app.mutationAbortController?.abort();
        app.mutationAbortController = new AbortController();
        try {
          await services.birds.updateProfile({ birdId: baseName.toLowerCase(), name: value, note }, { signal: app.mutationAbortController.signal });
          app.state.birdAliases[baseName] = value;
          app.state.birdNotes[baseName] = note;
          saveState();
          updateBirdLabels();
          profileSheet(baseName);
          updateConnectionStatus();
          showToast(`${value}'s profile is updated`);
        } catch (serviceFailure) {
          if (serviceFailure?.name !== 'AbortError' && target.isConnected) {
            serviceError.textContent = `${userFacingError(serviceFailure, 'The profile could not be saved.')} Review your changes and try again.`;
            showConnectionIssue('Bird Friend profile changes could not be synced.');
            target.disabled = false;
            target.classList.remove('loading-button');
            target.setAttribute('aria-busy', 'false');
          }
        }
        break;
      }
      case 'species-detail': speciesSheet(target.dataset.species || 'American Goldfinch'); break;
      case 'share-highlight': shareSheet('highlight'); break;
      case 'share-friend': shareSheet('profile', activeFriendId()); break;
      case 'share-profile': shareSheet('profile', target.dataset.bird || 'Sunny'); break;
      case 'friend-picker': friendPickerSheet(); break;
      case 'select-friend': {
        const friendId = target.dataset.bird;
        if (!birdData[friendId]) break;
        app.activeChatRequest = '';
        app.chatAbortController?.abort();
        $('#typingMessage')?.remove();
        setChatBusy(false);
        app.state.activeFriend = friendId;
        saveState();
        updateActiveFriendUI();
        renderChat();
        closeSheet({ skipFocus: true });
        haptic([6, 24, 8]);
        showToast(`Chatting with ${birdName(friendId)}`);
        break;
      }
      case 'close-sheet': closeSheet(); break;
      case 'same-bird': {
        nameNewBirdSheet();
        haptic(6);
        break;
      }
      case 'back-to-confirmation': {
        confirmationSheet();
        haptic(5);
        break;
      }
      case 'create-named-profile': {
        const input = $('#newBirdNameInput');
        const value = input?.value.trim() || '';
        const nameError = $('[data-error="new-bird-name"]');
        if (!value) {
          input?.setAttribute('aria-invalid', 'true');
          if (nameError) nameError.textContent = 'Enter a name for this bird';
          input?.focus();
          break;
        }
        if (value.length > 18) {
          input.setAttribute('aria-invalid', 'true');
          if (nameError) nameError.textContent = 'Use 18 characters or fewer';
          input.focus();
          break;
        }
        const profileError = $('#newProfileError');
        profileError.textContent = '';
        target.disabled = true;
        target.classList.add('loading-button');
        target.setAttribute('aria-busy', 'true');
        app.mutationAbortController?.abort();
        app.mutationAbortController = new AbortController();
        try {
          await services.birds.confirmVisitor({ visitId: 'visit-2026-08-09-0642', decision: 'same_bird', birdId: 'juniper', profileName: value }, { signal: app.mutationAbortController.signal });
          app.state.birdAliases.Juniper = value;
          app.state.unknownConfirmed = true;
          saveState();
          renderPersistentState();
          profileSheet('Juniper');
          updateConnectionStatus();
          haptic([9, 35, 12]);
          showToast(`${value}'s Bird Friend profile is ready`);
        } catch (error) {
          if (error?.name !== 'AbortError' && target.isConnected) {
            profileError.textContent = `${userFacingError(error, 'This profile could not be created.')} Try again.`;
            showConnectionIssue('Bird confirmation could not be synced.');
            target.disabled = false;
            target.classList.remove('loading-button');
            target.setAttribute('aria-busy', 'false');
          }
        }
        break;
      }
      case 'not-same': {
        const confirmationError = $('#confirmationError');
        confirmationError.textContent = '';
        target.disabled = true;
        target.setAttribute('aria-busy', 'true');
        app.mutationAbortController?.abort();
        app.mutationAbortController = new AbortController();
        try {
          await services.birds.confirmVisitor({ visitId: 'visit-2026-08-09-0642', decision: 'different_bird' }, { signal: app.mutationAbortController.signal });
          closeSheet();
          updateConnectionStatus();
          showToast('Thanks—AI will keep learning');
        } catch (error) {
          if (error?.name !== 'AbortError' && target.isConnected) {
            confirmationError.textContent = `${userFacingError(error, 'Your feedback could not be saved.')} Try again.`;
            showConnectionIssue('Bird confirmation could not be synced.');
            target.disabled = false;
            target.setAttribute('aria-busy', 'false');
          }
        }
        break;
      }
      case 'chat-with-bird': {
        const friendId = birdData[target.dataset.bird] ? target.dataset.bird : 'Sunny';
        app.state.activeFriend = friendId;
        saveState();
        closeSheet({ skipFocus: true });
        switchTab('friends');
        updateActiveFriendUI();
        renderChat();
        break;
      }
      case 'highlights': highlightSheet(target.classList.contains('round-play')); break;
      case 'highlight-play': {
        const video = $('video', target.closest('.highlight-media, .sheet-hero'));
        if (!video) break;
        video.play().catch(() => showToast('This highlight could not be played'));
        break;
      }
      case 'highlight-select': {
        const detailVideo = $('#highlightDetailVideo');
        if (detailVideo) {
          detailVideo.pause();
          detailVideo.currentTime = 0;
          detailVideo.controls = false;
          const playButton = $('[data-action="highlight-play"]', detailVideo.parentElement);
          if (playButton) playButton.hidden = false;
        }
        $$('.notice-row', sheetBody).forEach((row) => {
          const selected = row === target;
          row.classList.toggle('is-selected', selected);
          row.setAttribute('aria-pressed', String(selected));
        });
        const highlightTitle = $('.sheet-section h3', sheetBody);
        const highlightMeta = $('.sheet-section p', sheetBody);
        const progress = $('#highlightProgress');
        if (highlightTitle) highlightTitle.textContent = target.dataset.title;
        if (highlightMeta) highlightMeta.textContent = target.dataset.meta;
        if (progress) { progress.style.transition = 'none'; progress.style.width = '0%'; }
        haptic(5);
        break;
      }
      case 'notification-filter': notificationsSheet(target.dataset.noticeFilter || 'friend'); break;
      case 'clear-shop-search': {
        const searchInput = $('#shopSearchInput');
        if (searchInput) {
          searchInput.value = '';
          applyShopFilters();
          searchInput.focus({ preventScroll: true });
        }
        break;
      }
      case 'product-detail':
        if (target.dataset.variant) app.productSelections[target.dataset.id] = target.dataset.variant;
        productDetailSheet(target.dataset.id);
        break;
      case 'product-variant': selectProductVariant(target.dataset.id, target.dataset.variant); break;
      case 'review-jump': $('#productReviews')?.scrollIntoView({ behavior: 'smooth', block: 'start' }); break;
      case 'digital-purchase': {
        const item = catalog[target.dataset.id];
        const variant = getVariant(target.dataset.id, target.dataset.variant);
        if (!item || !variant) break;
        const original = target.innerHTML;
        target.disabled = true;
        target.classList.add('loading-button');
        target.setAttribute('aria-busy', 'true');
        setTimeout(() => {
          if (!target.isConnected) return;
          target.disabled = false;
          target.classList.remove('loading-button');
          target.setAttribute('aria-busy', 'false');
          target.innerHTML = original;
          showToast('Apple purchase confirmation opens in the iOS build');
          haptic([10, 28, 12]);
        }, 520);
        break;
      }
      case 'cart': cartSheet(); break;
      case 'add-cart': {
        const id = target.dataset.id || productNameToId[target.dataset.item] || 'feed';
        const variant = getVariant(id, target.dataset.variant);
        if (!variant || !catalog[id]) break;
        const lineKey = cartLineKey(id, variant.id);
        app.state.cart[lineKey] = Math.min(20, (app.state.cart[lineKey] || 0) + 1);
        saveState();
        updateBadges();
        animateCartAdd(target, catalog[id]);
        haptic(10);
        break;
      }
      case 'cart-change': {
        const id = target.dataset.id;
        const next = Math.max(0, (app.state.cart[id] || 0) + Number(target.dataset.delta));
        if (next) app.state.cart[id] = next;
        else delete app.state.cart[id];
        saveState();
        updateBadges();
        cartSheet();
        break;
      }
      case 'go-shop': closeSheet({ skipFocus: true }); switchTab('shop'); break;
      case 'go-home': closeSheet({ skipFocus: true }); switchTab('home'); break;
      case 'checkout': checkoutSheet(); break;
      case 'payment':
        app.checkoutPayment = target.dataset.payment;
        $$('.choice-row').forEach((row) => {
          const selected = row === target;
          row.classList.toggle('is-selected', selected);
          row.setAttribute('aria-checked', String(selected));
        });
        {
          const submit = $('#submitOrderButton');
          const securePaymentNote = $('#securePaymentNote');
          const total = formatMoney(cartTotal());
          securePaymentNote.hidden = app.checkoutPayment !== 'card';
          submit.classList.toggle('apple-pay-button', app.checkoutPayment === 'apple-pay');
          submit.textContent = app.checkoutPayment === 'apple-pay'
            ? ` Pay ${total}`
            : app.checkoutPayment === 'paypal'
              ? 'Continue with PayPal'
              : `Pay ${total} Securely`;
        }
        haptic(4);
        break;
      case 'submit-order': {
        if (app.busy.checkout) break;
        if (!validateCheckout()) { haptic([20, 30, 20]); break; }
        const checkoutError = $('#checkoutError');
        checkoutError.textContent = '';
        target.classList.add('loading-button');
        target.setAttribute('aria-busy', 'true');
        target.disabled = true;
        app.busy.checkout = true;
        app.checkoutAbortController?.abort();
        app.checkoutAbortController = new AbortController();
        const shipping = {
          recipient: $('#recipientInput').value.trim(),
          phone: $('#phoneInput').value.trim(),
          address: $('#addressInput').value.trim(),
        };
        app.checkoutProfile = { ...shipping };
        const cart = Object.entries(app.state.cart).flatMap(([lineKey, quantity]) => {
          const line = resolveCartLine(lineKey, quantity);
          return line ? [{ productId: line.productId, variantId: line.variant.id, quantity }] : [];
        });
        try {
          const result = await services.checkout.submit({
            cart,
            shipping,
            paymentMethod: app.checkoutPayment,
            displayTotal: cartTotal(),
            idempotencyKey: app.checkoutIdempotencyKey,
          }, { signal: app.checkoutAbortController.signal });
          if (result.redirectUrl) {
            const redirect = new URL(result.redirectUrl, location.origin);
            if (!['https:', 'http:'].includes(redirect.protocol)) throw new Error('Invalid payment redirect');
            location.assign(redirect.href);
            break;
          }
          const order = result.order;
          app.state.orders.push(order);
          app.state.cart = {};
          saveState();
          renderPersistentState();
          app.checkoutProfile = { ...defaultCheckoutProfile };
          app.checkoutIdempotencyKey = '';
          orderSuccessSheet(order);
          updateConnectionStatus();
        } catch (error) {
          if (error?.name !== 'AbortError' && target.isConnected) {
            checkoutError.textContent = `${userFacingError(error, 'Payment could not be completed.')} Your cart is saved—review your details and try again.`;
            target.disabled = false;
            target.classList.remove('loading-button');
            target.setAttribute('aria-busy', 'false');
            showConnectionIssue('Checkout is temporarily unavailable. Your cart is saved.');
            checkoutError.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
          }
        } finally {
          app.busy.checkout = false;
        }
        break;
      }
      case 'orders': orderSheet(); break;
      case 'membership': membershipSheet(); break;
      case 'settings': settingsSheet(); break;
      case 'set-appearance': updateAppearance(target); break;
      case 'device-settings': deviceSettingsSheet(); break;
      case 'regenerate-story': {
        if (app.busy.story) break;
        const baseName = target.dataset.bird || 'Sunny';
        const storyError = $('#storyError');
        storyError.textContent = '';
        app.busy.story = true;
        app.storyAbortController?.abort();
        app.storyAbortController = new AbortController();
        const previousLabel = target.textContent;
        target.textContent = 'Writing…';
        target.disabled = true;
        target.setAttribute('aria-busy', 'true');
        try {
          const result = await services.stories.generate({ birdId: baseName.toLowerCase(), currentStory: birdStory(baseName) }, { signal: app.storyAbortController.signal });
          app.state.birdStories[baseName] = result.story;
          saveState();
          const storyText = $('#travelStoryText');
          if (storyText) storyText.textContent = result.story;
          updateConnectionStatus();
          showToast('Travel story updated');
        } catch (error) {
          if (error?.name !== 'AbortError' && target.isConnected) {
            storyError.textContent = `${userFacingError(error, 'The story could not be updated.')} Try again when you’re ready.`;
            showConnectionIssue('AI story writing is temporarily unavailable.');
          }
        } finally {
          app.busy.story = false;
          if (target.isConnected) {
            target.textContent = previousLabel;
            target.disabled = false;
            target.setAttribute('aria-busy', 'false');
          }
        }
        break;
      }
      case 'retry-chat':
        target.closest('.chat-error')?.remove();
        handleChat(app.lastChatInput, { retry: true });
        break;
      case 'cycle-format': {
        const formats = ['1080p', '2K', '720p'];
        const next = formats[(formats.indexOf(app.state.device.format) + 1) % formats.length];
        await updateDeviceValue('format', next, target); break;
      }
      case 'cycle-duration': {
        const values = ['15–30 sec', '30–60 sec', '10–15 sec'];
        const next = values[(values.indexOf(app.state.device.highlightDuration) + 1) % values.length];
        await updateDeviceValue('highlightDuration', next, target); break;
      }
      case 'cycle-daily': {
        const next = app.state.device.dailyHighlights >= 5 ? 1 : app.state.device.dailyHighlights + 1;
        await updateDeviceValue('dailyHighlights', next, target); break;
      }
      case 'live-more': closeLive(); setTimeout(deviceSettingsSheet, 340); break;
      default: break;
    }
  }

  document.addEventListener('click', (event) => {
    const tabButton = event.target.closest('[data-tab]');
    if (tabButton) return switchTab(tabButton.dataset.tab);

    const tabTarget = event.target.closest('[data-tab-target]');
    if (tabTarget) return switchTab(tabTarget.dataset.tabTarget);

    const atlasButton = event.target.closest('[data-atlas-view]');
    if (atlasButton) {
      $$('[data-atlas-view]').forEach((button) => {
        const selected = button === atlasButton;
        button.classList.toggle('is-selected', selected);
        button.setAttribute('aria-selected', String(selected));
      });
      $$('[data-atlas-panel]').forEach((panel) => panel.classList.toggle('is-active', panel.dataset.atlasPanel === atlasButton.dataset.atlasView));
      haptic(5);
      return;
    }

    const category = event.target.closest('[data-category]');
    if (category) {
      $$('[data-category]').forEach((button) => {
        const selected = button === category;
        button.classList.toggle('is-selected', selected);
        button.setAttribute('aria-pressed', String(selected));
      });
      applyShopFilters();
      return;
    }

    const share = event.target.closest('[data-share]');
    if (share) { handleShare(share.dataset.share); return; }

    const toggle = event.target.closest('.toggle[data-setting]');
    if (toggle) { updateToggle(toggle); return; }

    const actionTarget = event.target.closest('[data-action]');
    if (actionTarget) handleAction(actionTarget.dataset.action, actionTarget);
  });

  document.addEventListener('input', (event) => {
    if (event.target.matches('#shopSearchInput')) applyShopFilters();
    if (event.target.matches('#newBirdNameInput')) {
      const value = event.target.value.trim();
      const createButton = $('#createNamedProfileButton');
      if (createButton) createButton.disabled = !value || value.length > 18;
      event.target.setAttribute('aria-invalid', 'false');
      const error = $('[data-error="new-bird-name"]');
      if (error) error.textContent = '';
    }
    if (event.target.closest('#profileEditForm')) {
      const saveButton = $('#saveProfileButton');
      if (saveButton) saveButton.disabled = false;
    }
    if (event.target.matches('[data-field]')) {
      event.target.setAttribute('aria-invalid', 'false');
      const error = $(`[data-error="${event.target.dataset.field}"]`);
      if (error) error.textContent = '';
    }
  });

  document.addEventListener('submit', (event) => {
    if (!event.target.matches('#newBirdProfileForm')) return;
    event.preventDefault();
    const createButton = $('#createNamedProfileButton');
    if (createButton && !createButton.disabled) handleAction('create-named-profile', createButton);
  });

  document.addEventListener('keydown', (event) => {
    if ((event.key === 'Enter' || event.key === ' ') && event.target.matches('[role="button"][data-action]')) {
      event.preventDefault();
      handleAction(event.target.dataset.action, event.target);
    }
    if (event.key === 'Escape') {
      if (!liveOverlay.hidden) closeLive();
      else closeSheet();
    }
    if (event.key === 'Tab' && app.sheetOpen && !sheet.classList.contains('allows-tabs')) {
      const root = sheet;
      const focusable = $$('button:not([disabled]), input:not([disabled]), [tabindex="0"]', root).filter((element) => !element.hidden && element.offsetParent !== null);
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    }
  });

  scrim.addEventListener('click', closeSheet);
  $('#chatForm').addEventListener('submit', (event) => { event.preventDefault(); handleChat($('#chatInput').value); });
  $('#shopSearchForm').addEventListener('submit', (event) => { event.preventDefault(); applyShopFilters(); $('#shopSearchInput').blur(); });
  $$('.suggestions button').forEach((button) => button.addEventListener('click', () => handleChat(button.dataset.suggestion)));

  let drag = null;
  sheetGrabber.addEventListener('pointerdown', (event) => {
    if (!app.sheetOpen) return;
    sheetGrabber.setPointerCapture(event.pointerId);
    const transform = getComputedStyle(sheet).transform;
    const matrix = transform === 'none' ? null : new DOMMatrixReadOnly(transform);
    drag = { id: event.pointerId, startY: event.clientY, baseY: matrix?.m42 || 0, points: [{ y: event.clientY, t: performance.now() }] };
    sheet.style.transition = 'none';
  });
  sheetGrabber.addEventListener('pointermove', (event) => {
    if (!drag || drag.id !== event.pointerId) return;
    const raw = drag.baseY + event.clientY - drag.startY;
    const height = sheet.getBoundingClientRect().height;
    const y = raw < 0 ? (raw * height * .18) / (height + .18 * Math.abs(raw)) : raw;
    sheet.style.transform = `translateY(${y}px)`;
    const now = performance.now();
    drag.points.push({ y: event.clientY, t: now });
    drag.points = drag.points.filter((point) => now - point.t < 120);
    scrim.style.opacity = String(Math.max(0, 1 - Math.max(0, y) / height));
  });
  function finishSheetDrag(event) {
    if (!drag || drag.id !== event.pointerId) return;
    const points = drag.points;
    const first = points[0];
    const last = points[points.length - 1];
    const velocity = last && first && last.t !== first.t ? ((last.y - first.y) / (last.t - first.t)) * 1000 : 0;
    const transform = getComputedStyle(sheet).transform;
    const currentY = transform === 'none' ? 0 : new DOMMatrixReadOnly(transform).m42;
    const projected = currentY + (velocity / 1000) * .99 / (1 - .99);
    const dismiss = projected > sheet.getBoundingClientRect().height * .35 || velocity > 850;
    drag = null;
    sheet.style.transition = '';
    scrim.style.opacity = '';
    if (dismiss) closeSheet();
    else sheet.style.transform = '';
  }
  sheetGrabber.addEventListener('pointerup', finishSheetDrag);
  sheetGrabber.addEventListener('pointercancel', finishSheetDrag);

  $('#todayLabel').textContent = 'Sunday, August 16';
  const updateClock = () => {
    const now = new Date();
    $('.status-bar > span:first-child').textContent = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit' }).format(now);
  };
  updateClock();
  setInterval(updateClock, 30000);
  addEventListener('online', updateConnectionStatus);
  addEventListener('offline', updateConnectionStatus);
  document.addEventListener('visibilitychange', syncActiveFriendAvatarMedia);
  updateConnectionStatus();

  bindHighlightVideo($('#homeHighlightVideo'), {
    duration: $('#homeHighlightDuration'),
  });

  switchTab(app.state.activeTab || 'home', { force: true, quiet: true, skipSave: true });
  renderPersistentState();
  renderChat();
})();
