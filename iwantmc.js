// 1. QUICKSAND
elements.quicksand = {
    color: ["#d6b98b", "#cbb082", "#dec194"],
    behavior: [
        "XX|XX|XX",
        "M2%10|XX|M2%10",
        "M2|M1|M2"
    ],
    category: "land",
    state: "solid",
    density: 1100, // Lighter than humans, rocks, and metals so they sink right through it
    viscosity: 8000,
    reactions: {
        "water": { elem1: "mud", elem2: "mud", chance: 0.2 },
        "fire": { elem1: "glass", tempMin: 1700 }
    }
};

// 2. CAT
elements.cat = {
    color: ["#f4a460", "#555555", "#ffffff", "#2b2b2b", "#d2b48c"],
    behavior: [
        "XX|XX|XX",
        "M2%15|XX|M2%15",
        "XX|M1|XX"
    ],
    category: "life",
    state: "solid",
    density: 1050,
    tempHigh: 120,
    stateHigh: "cooked_meat",
    tempLow: -18,
    stateLow: "frozen_meat",
    burn: 40,
    burnTime: 100,
    burnInto: "cooked_meat",
    breakInto: "blood",
    reactions: {
        "rat": { elem2: "blood", chance: 0.5 },
        "milk": { elem2: null, chance: 0.4 },
        "fish": { elem2: null, chance: 0.4 },
        "water": { elem1: "cat", func: (pixel) => { tryMove(pixel, pixel.x, pixel.y - 2); } } // Jumps away from water!
    }
};

// 3. COW
elements.cow = {
    color: ["#ffffff", "#3b2f2f", "#8b5a2b"],
    behavior: [
        "XX|XX|XX",
        "M2%8|XX|M2%8",
        "XX|M1|XX"
    ],
    category: "life",
    state: "solid",
    density: 1200,
    tempHigh: 120,
    stateHigh: "cooked_meat",
    tempLow: -18,
    stateLow: "frozen_meat",
    burn: 40,
    burnTime: 120,
    burnInto: "cooked_meat",
    breakInto: "blood",
    reactions: {
        "grass": { elem2: null, chance: 0.3 },
        "wheat": { elem2: null, chance: 0.3 },
        "hay": { elem2: null, chance: 0.3 }
    },
    tick: function(pixel) {
        // Occasionally produces milk underneath/beside itself if space is open
        if (Math.random() < 0.003) {
            if (isEmpty(pixel.x, pixel.y + 1)) {
                createPixel("milk", pixel.x, pixel.y + 1);
            } else if (isEmpty(pixel.x + 1, pixel.y)) {
                createPixel("milk", pixel.x + 1, pixel.y);
            }
        }
    }
};

// 4. CLEANIE (1-pixel light-brownish peach healer/purifier creature)
elements.cleanie = {
    color: ["#e8b89a", "#dfa989", "#eebfa2"],
    behavior: [
        "XX|XX|XX",
        "M2%25|XX|M2%25",
        "XX|M1|XX"
    ],
    category: "life",
    state: "solid",
    density: 1050,
    tempHigh: 100,
    stateHigh: "cooked_meat",
    tempLow: -15,
    stateLow: "frozen_meat",
    burn: 50,
    burnTime: 80,
    burnInto: "cooked_meat",
    breakInto: "blood",
    reactions: {
        // Purifies dirty water and dirty elements
        "dirty_water": { elem2: "water", chance: 0.8 },
        "slime": { elem2: "water", chance: 0.6 },
        "mud": { elem2: "dirt", chance: 0.6 },
        "rust": { elem2: "iron", chance: 0.6 },
        "ash": { elem2: "dirt", chance: 0.5 },
        "rotten_meat": { elem2: "meat", chance: 0.6 },
        // Grows grass on dirt and revives dead plants
        "dirt": { elem2: "grass", chance: 0.35 },
        "dead_plant": { elem2: "plant", chance: 0.8 },
        // Dies to lethal hazards like humans and leaves blood
        "acid": { elem1: "blood" },
        "lava": { elem1: "cooked_meat" },
        "poison": { elem1: "blood" },
        "virus": { elem1: "blood" }
    },
    tick: function(pixel) {
        // Also waters/sprouts grass directly below its feet as it walks
        if (Math.random() < 0.15 && !outOfBounds(pixel.x, pixel.y + 1)) {
            let below = pixelMap[pixel.x][pixel.y + 1];
            if (below) {
                if (below.element === "dirt") {
                    changePixel(below, "grass");
                } else if (below.element === "dead_plant") {
                    changePixel(below, "plant");
                }
            }
        }
    }
};

// Releases blood when erased/killed with the Erase tool (just like humans!)
if (typeof onPixelDelete === "function") {
    const _oldDelete = onPixelDelete;
    onPixelDelete = function(pixel) {
        let wasCleanie = pixel && pixel.element === "cleanie";
        let x = pixel ? pixel.x : 0;
        let y = pixel ? pixel.y : 0;
        _oldDelete.apply(this, arguments);
        if (wasCleanie && isEmpty(x, y)) {
            createPixel("blood", x, y);
        }
    };
}
