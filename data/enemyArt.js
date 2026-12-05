// Enemy pictures for the Graphic displays, split into a background and a separate
// enemy sprite so the enemy can react (flash, recoil, fade, zone highlights).
//
// Files (same names in assets/house/ and assets/full/):
//   <art>-bg@2x.png      the scene without the enemy (390 x 844)
//   <art>-sprite@2x.png  the enemy alone, transparent background
//
// box: where the sprite sits on the 390 x 844 screen, in CSS pixels (x can be
// negative: the sprite may hang off the left edge).
// zones: the four targets as [left, top, width, height] fractions of the sprite box.
// "left" and "right" are the screen's left and right, matching the Left and Right buttons.
// To swap art later: replace the PNGs and adjust these numbers.
// Slice 2 enemies (cutthroat, brute, banditCaptain, ghoul) also give "art": the file
// name stem in assets/ (e.g. bandit-captain-sprite@2x.png). Their keys should match
// the enemy ids used in data/enemies.js; rename here if the ids differ.

export const ENEMY_ART = {
  "barrowKnight": {
    "box": {
      "x": -25,
      "y": 185,
      "w": 440,
      "h": 447
    },
    "zones": {
      "head": [
        0.34,
        0.0,
        0.3,
        0.2
      ],
      "left": [
        0.1,
        0.2,
        0.42,
        0.46
      ],
      "right": [
        0.52,
        0.2,
        0.4,
        0.46
      ],
      "legs": [
        0.18,
        0.66,
        0.66,
        0.34
      ]
    }
  },
  "werewolf": {
    "box": {
      "x": -4,
      "y": 205,
      "w": 410,
      "h": 471
    },
    "zones": {
      "head": [
        0.06,
        0.0,
        0.4,
        0.33
      ],
      "left": [
        0.02,
        0.33,
        0.46,
        0.3
      ],
      "right": [
        0.48,
        0.22,
        0.46,
        0.41
      ],
      "legs": [
        0.08,
        0.63,
        0.86,
        0.37
      ]
    }
  },
  "cutthroat": {
    "box": {
      "x": 34,
      "y": 194,
      "w": 321,
      "h": 438
    },
    "zones": {
      "head": [
        0.22,
        0.0,
        0.28,
        0.24
      ],
      "left": [
        0.0,
        0.24,
        0.5,
        0.32
      ],
      "right": [
        0.5,
        0.24,
        0.5,
        0.32
      ],
      "legs": [
        0.08,
        0.56,
        0.84,
        0.44
      ]
    },
    "art": "cutthroat"
  },
  "brute": {
    "box": {
      "x": 63,
      "y": 181,
      "w": 264,
      "h": 451
    },
    "zones": {
      "head": [
        0.26,
        0.12,
        0.26,
        0.2
      ],
      "left": [
        0.05,
        0.3,
        0.45,
        0.28
      ],
      "right": [
        0.5,
        0.3,
        0.45,
        0.28
      ],
      "legs": [
        0.1,
        0.58,
        0.85,
        0.42
      ]
    },
    "art": "brute"
  },
  "banditCaptain": {
    "box": {
      "x": 42,
      "y": 188,
      "w": 306,
      "h": 444
    },
    "zones": {
      "head": [
        0.31,
        0.0,
        0.24,
        0.2
      ],
      "left": [
        0.05,
        0.2,
        0.43,
        0.4
      ],
      "right": [
        0.48,
        0.2,
        0.48,
        0.4
      ],
      "legs": [
        0.15,
        0.6,
        0.7,
        0.4
      ]
    },
    "art": "bandit-captain"
  },
  "ghoul": {
    "box": {
      "x": 37,
      "y": 210,
      "w": 315,
      "h": 422
    },
    "zones": {
      "head": [
        0.14,
        0.0,
        0.3,
        0.26
      ],
      "left": [
        0.0,
        0.26,
        0.45,
        0.34
      ],
      "right": [
        0.45,
        0.2,
        0.55,
        0.4
      ],
      "legs": [
        0.12,
        0.6,
        0.8,
        0.4
      ]
    },
    "art": "ghoul"
  }
};
