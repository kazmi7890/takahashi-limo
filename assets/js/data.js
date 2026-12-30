/* ═══════════════════════════════════════════════════════════════════
   TAKAHASHI LIMOUSINE — fleet & gallery data
   Capacities are typical; exact vehicle, capacity and availability
   are confirmed by phone for every booking.
   ═══════════════════════════════════════════════════════════════════ */

window.TL_FLEET = [
  {
    id: 'stretch-limousines',
    idx: '01',
    name: 'Stretch Limousines',
    cat: 'stretch',
    catLabel: 'Stretch & Party',
    tag: 'Make an entrance.',
    img: 'assets/img/stretch-limousine-dusk-1024.webp',
    alt: 'White stretch limousine photographed at dusk',
    pax: 'Up to 10 guests',
    specs: [
      ['Passengers', 'Up to 10'],
      ['Luggage', 'Soft bags only'],
      ['Class', 'Stretch limousine'],
      ['Cabin', 'Ambient lighting & bar console']
    ],
    ideal: ['Proms & homecomings', 'Weddings', 'Bachelor & bachelorette nights', 'VIP arrivals'],
    copy: 'A classic stretch with ambient lighting, bar consoles and a cabin built for the moment before the moment — the entrance is part of the evening.'
  },
  {
    id: 'party-buses',
    idx: '02',
    name: 'Party Buses',
    cat: 'stretch',
    catLabel: 'Stretch & Party',
    tag: 'Bring everyone together.',
    img: 'assets/img/party-bus-exterior-night-1920.webp',
    alt: 'White party bus exterior at night with interior lights on',
    pax: 'Up to 30 guests',
    specs: [
      ['Passengers', 'Up to 30'],
      ['Luggage', 'Perimeter storage'],
      ['Class', 'Party bus'],
      ['Cabin', 'Dance floor, sound & lighting']
    ],
    ideal: ['Birthdays', 'Bachelor weekends', 'Concert & game nights', 'Group celebrations'],
    copy: 'Dance floors, premium sound systems and ambient lighting with space for the entire guest list — the celebration starts the moment everyone boards.'
  },
  {
    id: 'cadillac-escalade',
    idx: '03',
    name: 'Cadillac Escalade',
    cat: 'exec',
    catLabel: 'Executive SUV',
    tag: 'Arrive in style.',
    img: 'assets/img/cadillac-escalade-exterior-1536.webp',
    alt: 'Black Cadillac Escalade SUV photographed from the rear three-quarter angle',
    pax: 'Up to 6 guests',
    specs: [
      ['Passengers', 'Up to 6'],
      ['Luggage', '5 large cases'],
      ['Class', 'Full-size luxury SUV'],
      ['Cabin', 'Leather captain’s chairs']
    ],
    ideal: ['Executive airport arrivals', 'Corporate road shows', 'VIP city transfers', 'Hotel-to-venue runs'],
    copy: 'The flagship of the fleet — a commanding Escalade with a quiet cabin, captain’s chairs and room for the carry-on set. Our most requested vehicle for executive arrivals and red-carpet entrances.'
  },
  {
    id: 'mercedes-benz-sedan',
    idx: '04',
    name: 'Mercedes-Benz Sedan',
    cat: 'exec',
    catLabel: 'Executive Sedan',
    tag: 'Quiet, composed travel.',
    img: 'assets/img/mercedes-benz-sedan-exterior-1536.webp',
    alt: 'White Mercedes-Benz sedan photographed from the front three-quarter angle',
    pax: 'Up to 3 guests',
    specs: [
      ['Passengers', 'Up to 3'],
      ['Luggage', '3 cases'],
      ['Class', 'Executive sedan'],
      ['Cabin', 'Insulated, whisper-quiet']
    ],
    ideal: ['Solo business travel', 'Executive point-to-point', 'Board meetings', 'Quiet airport runs'],
    copy: 'German engineering tuned for the back seat — an insulated cabin, a composed ride and a chauffeur who treats the route as a schedule, not a suggestion.'
  },
  {
    id: 'lincoln-continental',
    idx: '05',
    name: 'Lincoln Continental',
    cat: 'exec',
    catLabel: 'Executive Sedan',
    tag: 'Comfort on every mile.',
    img: 'assets/img/lincoln-continental-exterior-1536.webp',
    alt: 'Lincoln Continental sedan photographed from the front three-quarter angle',
    pax: 'Up to 4 guests',
    specs: [
      ['Passengers', 'Up to 4'],
      ['Luggage', '3 cases'],
      ['Class', 'American luxury sedan'],
      ['Cabin', '10-way adjustable rear seating']
    ],
    ideal: ['Airport transfers', 'Wedding party transport', 'Diplomatic transfers', 'Hourly charter'],
    copy: 'An American luxury sedan with a supple, isolated ride and a rear seat built for arriving relaxed — equally at home on a wedding timeline or a boardroom schedule.'
  },
  {
    id: 'lincoln-navigator',
    idx: '06',
    name: 'Lincoln Navigator',
    cat: 'exec',
    catLabel: 'Executive SUV',
    tag: 'Room for the whole group.',
    img: 'assets/img/lincoln-navigator-exterior-1536.webp',
    alt: 'Lincoln Navigator SUV photographed from the front three-quarter angle',
    pax: 'Up to 7 guests',
    specs: [
      ['Passengers', 'Up to 7'],
      ['Luggage', '6 large cases'],
      ['Class', 'Full-size luxury SUV'],
      ['Cabin', 'Three rows, captain’s chairs']
    ],
    ideal: ['Family airport runs', 'Small group transfers', 'Golf & leisure days', 'Corporate travel'],
    copy: 'Three rows of seating and generous luggage space without surrendering the executive feel — the practical choice when the guest list is one size larger than a sedan allows.'
  },
  {
    id: 'cadillac-xts',
    idx: '07',
    name: 'Cadillac XTS',
    cat: 'exec',
    catLabel: 'Executive Sedan',
    tag: 'A refined ride across town.',
    img: 'assets/img/cadillac-xts-exterior-1536.webp',
    alt: 'Cadillac XTS sedan photographed from the front three-quarter angle',
    pax: 'Up to 3 guests',
    specs: [
      ['Passengers', 'Up to 3'],
      ['Luggage', '3 cases'],
      ['Class', 'Full-size luxury sedan'],
      ['Cabin', 'Formal, softly isolated']
    ],
    ideal: ['Corporate travel', 'Point-to-point runs', 'Evening events', 'Hourly by-the-hour'],
    copy: 'Full-size comfort with formal styling and a smooth, isolated cabin — the composed way to move across town between meetings, dinners and venues.'
  },
  {
    id: 'mercedes-sprinter',
    idx: '08',
    name: 'Mercedes Sprinter Van',
    cat: 'group',
    catLabel: 'Group & Sprinter',
    tag: 'Travel together in comfort.',
    img: 'assets/img/mercedes-sprinter-exterior-1322.webp',
    alt: 'Black Mercedes-Benz Sprinter van exterior',
    pax: 'Up to 14 guests',
    specs: [
      ['Passengers', 'Up to 14'],
      ['Luggage', '14 cases'],
      ['Class', 'High-roof executive van'],
      ['Cabin', 'Standing height, executive seating']
    ],
    ideal: ['Airport groups', 'Corporate crews', 'Wedding shuttles', 'Tour groups'],
    copy: 'High-roof standing room, executive seating and luggage capacity for the whole party — the vehicle that keeps a group together without splitting across two cars.'
  },
  {
    id: 'charter-bus',
    idx: '09',
    name: 'Charter Bus',
    cat: 'group',
    catLabel: 'Group & Sprinter',
    tag: 'Move the whole group together.',
    img: 'assets/img/charter-bus-exterior-1536.webp',
    alt: 'Charter bus photographed from the side',
    pax: 'Up to 56 guests',
    specs: [
      ['Passengers', 'Up to 56'],
      ['Luggage', 'Underfloor bays'],
      ['Class', 'Motorcoach'],
      ['Cabin', 'Reclining seats, climate control']
    ],
    ideal: ['Wedding shuttles', 'Corporate offsites', 'School & church groups', 'Long-distance transfers'],
    copy: 'Coach seating, climate control and underfloor luggage bays for larger parties and longer routes — one vehicle, one timeline, everyone arrives together.'
  }
];

window.TL_GALLERY = [
  /* Real photography — exteriors */
  { img: 'assets/img/hummer-stretch-limo-dusk-1200.webp', cat: 'exterior', cap: 'Stretch Hummer — dusk', alt: 'White Hummer stretch limousine photographed at dusk with blue underglow' },
  { img: 'assets/img/group-with-stretch-limo-night-1080.webp', cat: 'exterior', cap: 'Night out — stretch limo', alt: 'Group of guests posing beside a white stretch limousine at night' },

  /* Real photography — interiors */
  { img: 'assets/img/party-bus-executive-group-720.webp', cat: 'interior', cap: 'Party bus — executive group', alt: 'Group in suits seated inside a blue-lit party bus' },
  { img: 'assets/img/violet-lounge-guests-900.webp', cat: 'interior', cap: 'Violet lounge — guests', alt: 'Two guests seated in a violet-lit limousine lounge' },
  { img: 'assets/img/red-lit-limo-cabin-736.webp', cat: 'interior', cap: 'Red-lit cabin', alt: 'Guests inside a red-lit stretch limousine cabin' },
  { img: 'assets/img/illuminated-limo-guests-1080.webp', cat: 'interior', cap: 'Illuminated limousine cabin', alt: 'Guests inside an illuminated limousine cabin' },
  { img: 'assets/img/limo-neon-tour-poster-720.webp', video: 'assets/video/limo-neon-tour.mp4', cat: 'interior', cap: 'Neon cabin tour — video', alt: 'Video walkthrough of a green neon-lit stretch limousine interior' },

  /* Real photography — celebrations */
  { img: 'assets/img/stretch-limo-champagne-guests-850.webp', cat: 'celebration', cap: 'Champagne — stretch limo', alt: 'Guests with champagne inside a stretch limousine' },
  { img: 'assets/img/party-bus-champagne-guests-900.webp', cat: 'celebration', cap: 'Champagne — party bus', alt: 'Guests raising champagne flutes inside a party bus' },
  { img: 'assets/img/night-out-cabin-city-lights-1200.webp', cat: 'celebration', cap: 'Night out — city lights', alt: 'Group of guests inside a limousine with city lights through the window' },
  { img: 'assets/img/group-celebration-red-blue-cabin-1024.webp', cat: 'celebration', cap: 'Celebration cabin — red & blue', alt: 'Group celebrating in a red and blue lit cabin' },
  { img: 'assets/img/celebration-cabin-group-01-1200.webp', cat: 'celebration', cap: 'Guests on board', alt: 'Guests celebrating together inside an illuminated party cabin' },
  { img: 'assets/img/wedding-group-green-cabin-1200.webp', cat: 'celebration', cap: 'Wedding party — green cabin', alt: 'Group seated together in a green-lit vehicle cabin' },
  { img: 'assets/img/group-red-circular-cabin-1200.webp', cat: 'celebration', cap: 'Circular cabin — red', alt: 'Group of guests inside a red-lit circular-ceiling cabin' },
  { img: 'assets/img/guests-blue-lit-cabin-01-1200.webp', cat: 'celebration', cap: 'Blue-lit cabin — one', alt: 'Guests seated in a blue-lit party cabin' },
  { img: 'assets/img/guests-blue-lit-cabin-02-1200.webp', cat: 'celebration', cap: 'Blue-lit cabin — two', alt: 'Guests seated together in a blue-lit cabin' },
  { img: 'assets/img/group-with-white-stretch-limo-1200.webp', cat: 'celebration', cap: 'Group with stretch limousine', alt: 'Group posing beside a white stretch limousine' },
  { img: 'assets/img/guests-sunglasses-cabin-736.webp', cat: 'celebration', cap: 'Dark cabin — sunglasses', alt: 'Two guests wearing sunglasses inside a dark limousine cabin' },
  { img: 'assets/img/party-bus-lounge-guests-736.webp', cat: 'celebration', cap: 'Party bus lounge', alt: 'Guests inside a blue and purple lit party bus' },
  { img: 'assets/img/pink-lit-party-bus-guests-736.webp', cat: 'celebration', cap: 'Pink-lit party bus', alt: 'Guests dancing inside a pink-lit party bus' },
  { img: 'assets/img/red-limo-celebration-guests-1200.webp', cat: 'celebration', cap: 'Red limo — celebration', alt: 'Guests celebrating inside a red-lit stretch limousine' }
];
