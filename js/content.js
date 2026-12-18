// Everything personal lives here. Edit the words, keep the quotes.
export const CONTENT = {
  to: 'Eden',
  from: 'Elijah',

  intro: "It's Christmas Eve. There's a box on the table with your name on it.",

  // The instant photo gift develops this picture. It's also taped to the closing letter.
  photo: 'assets/photo.jpg',
  photoCaption: 'Us, Christmas 2026',

  // Photos around the room. The first four hang in frames on the wall, and every one
  // is also a round ornament on the tree. Tap any of them in the game to see it up close.
  // `ornament` picks what shows in the round ornament: [across, down, zoom], each from 0 to 1
  // (0.5, 0.5 is the middle; a smaller zoom number crops in closer).
  photos: [
    { src: 'assets/photos/christmas-in-conway.jpg', caption: 'Christmas in Conway', ornament: [0.475, 0.57, 0.24] },
    { src: 'assets/photos/fountain.jpg', caption: 'The fountain, all lit up', ornament: [0.86, 0.27, 0.47] },
    { src: 'assets/photos/twinkle-lights.jpg', caption: 'Bundled up under the twinkle lights', ornament: [0.587, 0.585, 0.37] },
    { src: 'assets/photos/candy-tree.jpg', caption: 'The sweetest tree we found', ornament: [0.397, 0.44, 0.35] },
    { src: 'assets/photos/purple-umbrella.jpg', caption: 'Our purple umbrella', ornament: [0.41, 0.57, 0.7] }
  ],

  // One handwritten note per gift, revealed after you play with it.
  notes: {
    globe: "Shake things up with me anytime. Every snowy day is better when I'm next to you.",
    music: "This little song is yours. It's what my heart sounds like when you walk into a room.",
    photo: "Some pictures take a moment to show up. You were worth every second of waiting.",
    rocket: "A Rocket you can actually hug. The real one sends all eight legs' worth of love.",
    cocoa: "For every cold night: one cocoa, extra marshmallows, and me."
  },

  finale: {
    title: 'Merry Christmas, Eden',
    message: "Thank you for being my favorite part of this year. I can't wait for all the Christmases still to come. I love you."
  }
};
