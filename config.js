// Everything guests read on the page. Change the words here, then upload this file again.
window.WEDDING = {
  apiUrl: 'https://script.google.com/macros/s/AKfycbw6iq88s3tfuNrk3JbvA4NS4eKlDrAR5i4KJdFyhxghYAJKUfj0Sude1Me4Fl68fuq0dA/exec',

  partnerOne: 'Michael',
  partnerTwo: 'Samantha',
  intro: 'Come and celebrate with',
  request: 'Married already. Now for the party.',

  date: 'Saturday, 6 March 2027',
  time: '2pm \u2013 6pm',
  // The same moment in UTC, for the calendar button and the countdown (2pm Adelaide = 3:30am UTC).
  startUtc: '2027-03-06T03:30:00Z',
  endUtc: '2027-03-06T07:30:00Z',

  venue: '38b Koonga Avenue',
  address: 'Rostrevor SA 5073',
  mapUrl: 'https://www.google.com/maps/search/?api=1&query=38b+Koonga+Avenue+Rostrevor+SA+5073',

  after: 'Cocktails, nibbles & drinks',
  afterNote: 'Low-key and easy. No sit-down meal, no formalities.',
  parking: 'Please leave the space at the house free. Come by Uber, or park on a nearby street and walk a minute or so.',

  // Paintings. dayArt sits beside "The day", mapArt beside "Getting there", and photos fill the gallery.
  // Captions are optional. The paintings are made from the originals with tools/watercolour.py.
  dayArt: 'photos/art-backyard.webp',
  mapArt: 'photos/art-map.webp',
  photosTitle: 'A few favourites.',
  photos: [
    { src: 'photos/art-together.webp', caption: '' },
    { src: 'photos/art-samantha.webp', caption: '' },
    { src: 'photos/art-silly.webp', caption: '' },
    { src: 'photos/art-walking.webp', caption: '' }
  ],

  rsvpBy: '',
  footer: 'We can\u2019t wait to celebrate with you'
};
