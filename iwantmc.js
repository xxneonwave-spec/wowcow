// 1. UPDATE CLEANIE (dies to stench & acid_gas, shoots horizontal lasers at bawees!)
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
        // Lethal hazards (now includes stench & acid_gas!)
        "stench": { elem1: "blood" },
        "acid_gas": { elem1: "blood" },
        "acid": { elem1: "blood" },
        "lava": { elem1: "cooked_meat" },
        "poison": { elem1: "blood" },
        "virus": { elem1: "blood" }
    },
    tick: function(pixel) {
        // Sprout grass or revive dead plants under feet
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

        // Scan horizontally left and right for Bawees and shoot a horizontal laser!
        if (Math.random() < 0.25) {
            for (let dir of [-1, 1]) {
                for (let dist = 1; dist <= 25; dist++) {
                    let checkX = pixel.x + dir * dist;
                    if (outOfBounds(checkX, pixel.y)) break;
                    let target = pixelMap[checkX][pixel.y];
                    if (target) {
                        if (target.element === "bawee") {
                            let spawnX = pixel.x + dir;
                            if (!outOfBounds(spawnX, pixel.y) && isEmpty(spawnX, pixel.y)) {
                                createPixel("laser", spawnX, pixel.y);
                                let beam = pixelMap[spawnX][pixel.y];
                                if (beam) {
                                    beam.vx = dir * 2;
                                    beam.vy = 0;
                                }
                            }
                        }
                        break; // Stop scanning past any solid obstacle
                    }
                }
            }
        }
    }
};

// 2. BAWEE (Releases stench, kills plants, dies to Cleanie lasers)
elements.bawee = {
    color: ["#5c6b3c", "#46522d", "#6e7f49"],
    behavior: [
        "XX|CR:stench%3|XX",
        "M2%20|XX|M2%20",
        "XX|M1|XX"
    ],
    category: "life",
    state: "solid",
    density: 1050,
    tempHigh: 110,
    stateHigh: "cooked_meat",
    tempLow: -15,
    stateLow: "frozen_meat",
    burn: 60,
    burnTime: 70,
    burnInto: "ash",
    breakInto: "blood",
    reactions: {
        // Kills plants and turns grass into dirt
        "plant": { elem2: "dead_plant", chance: 0.7 },
        "grass": { elem2: "dirt", chance: 0.6 },
        "sapling": { elem2: "dead_plant", chance: 0.8 },
        "vine": { elem2: "dead_plant", chance: 0.7 },
        "flower_seed": { elem2: "dead_plant", chance: 0.7 },
        // Dies if hit by a laser
        "laser": { elem1: "blood", elem2: null }
    },
    tick: function(pixel) {
        // Also kills grass/plants right beneath its feet
        if (Math.random() < 0.2 && !outOfBounds(pixel.x, pixel.y + 1)) {
            let below = pixelMap[pixel.x][pixel.y + 1];
            if (below) {
                if (below.element === "grass") changePixel(below, "dirt");
                else if (below.element === "plant") changePixel(below, "dead_plant");
            }
        }
    }
};

// 3. GHAST (5-pixel floating creature that flies around & shoots heat_ray downward)
elements.ghast = {
    color: ["#f5f5f5", "#e2e2e2", "#d6d6d6"],
    behavior: [
        "M2%10|M2%8|M2%10",
        "M2%15|XX|M2%15",
        "M2%10|M2%8|M2%10"
    ],
    category: "life",
    state: "solid",
    density: 100,
    tempHigh: 400,
    stateHigh: "ash",
    burn: 20,
    burnTime: 100,
    burnInto: "ash",
    breakInto: "ash",
    onPlace: function(pixel) {
        // Spawns a 5-pixel plus-shaped Ghast body when placed
        const offsets = [
            [0, -1],
            [-1, 0], [1, 0],
            [0, 1]
        ];
        for (let [dx, dy] of offsets) {
            let nx = pixel.x + dx;
            let ny = pixel.y + dy;
            if (!outOfBounds(nx, ny) && isEmpty(nx, ny)) {
                createPixel("ghast", nx, ny);
            }
        }
    },
    tick: function(pixel) {
        // Hover and drift around the sky
        if (Math.random() < 0.35) {
            let dx = Math.floor(Math.random() * 3) - 1;
            let dy = Math.floor(Math.random() * 3) - 1;
            // Gently prefer staying in the upper half of the screen
            if (pixel.y > height * 0.55 && Math.random() < 0.6) dy = -1;
            tryMove(pixel, pixel.x + dx, pixel.y + dy);
        }

        // Shoot heat_ray straight downward toward the ground
        if (Math.random() < 0.04) {
            let fireY = pixel.y + 2;
            if (!outOfBounds(pixel.x, fireY) && isEmpty(pixel.x, fireY)) {
                createPixel("heat_ray", pixel.x, fireY);
                let ray = pixelMap[pixel.x][fireY];
                if (ray) {
                    ray.vx = 0;
                    ray.vy = 2;
                }
            }
        }
    }
};

// Releases blood when Cleanie or Bawee is erased with the Erase tool
if (typeof onPixelDelete === "function") {
    const _oldDelete = onPixelDelete;
    onPixelDelete = function(pixel) {
        let shouldBleed = pixel && (pixel.element === "cleanie" || pixel.element === "bawee");
        let x = pixel ? pixel.x : 0;
        let y = pixel ? pixel.y : 0;
        _oldDelete.apply(this, arguments);
        if (shouldBleed && isEmpty(x, y)) {
            createPixel("blood", x, y);
        }
    };
}
