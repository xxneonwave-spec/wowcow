// Global lock so Ghast spawns strictly 5 pixels per click
let spawningGhast = false;

// 1. CLEANIE (Jumps over pixels, swims in water, purifies dirty elements, shoots lasers at Bawees!)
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
        // Lethal hazards
        "stench": { elem1: "blood" },
        "acid_gas": { elem1: "blood" },
        "acid": { elem1: "blood" },
        "lava": { elem1: "cooked_meat" },
        "poison": { elem1: "blood" },
        "virus": { elem1: "blood" }
    },
    tick: function(pixel) {
        const waterTypes = ["water", "salt_water", "sugar_water", "dirty_water", "mercury", "honey", "sap", "caramel", "blood", "milk", "juice", "pool_water", "magma", "slime", "mayo", "vinegar", "ketchup"];

        // 1. SWIMMING: If inside or touching water, swim upward and horizontally
        let inWater = false;
        for (let [dx, dy] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) {
            let nx = pixel.x + dx;
            let ny = pixel.y + dy;
            if (!outOfBounds(nx, ny) && pixelMap[nx][ny] && waterTypes.includes(pixelMap[nx][ny].element)) {
                inWater = true;
                break;
            }
        }
        if (inWater && Math.random() < 0.65) {
            let swimDir = Math.random() < 0.5 ? -1 : 1;
            // Swim up to stay afloat, or paddle sideways
            if (!tryMove(pixel, pixel.x + swimDir, pixel.y - 1)) {
                tryMove(pixel, pixel.x, pixel.y - 1);
            }
        }

        // 2. JUMPING: Hop over 1-pixel or 2-pixel ledges in front of it
        if (!inWater && Math.random() < 0.3) {
            let dir = Math.random() < 0.5 ? -1 : 1;
            let frontX = pixel.x + dir;
            if (!outOfBounds(frontX, pixel.y) && !isEmpty(frontX, pixel.y)) {
                // Check if there is a 1-high or 2-high ledge it can jump onto
                if (!outOfBounds(frontX, pixel.y - 1) && isEmpty(frontX, pixel.y - 1) && isEmpty(pixel.x, pixel.y - 1)) {
                    tryMove(pixel, frontX, pixel.y - 1);
                } else if (!outOfBounds(frontX, pixel.y - 2) && isEmpty(frontX, pixel.y - 2) && isEmpty(pixel.x, pixel.y - 1) && isEmpty(pixel.x, pixel.y - 2)) {
                    tryMove(pixel, frontX, pixel.y - 2);
                }
            }
        }

        // 3. PLANT CARE: Sprout grass or revive dead plants under feet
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

        // 4. COMBAT: Scan horizontally and diagonally upward for flying Bawees and shoot lasers!
        if (Math.random() < 0.25) {
            const dirs = [
                [-1, 0], [1, 0],
                [-1, -1], [1, -1]
            ];
            for (let [dx, dy] of dirs) {
                for (let dist = 1; dist <= 25; dist++) {
                    let checkX = pixel.x + dx * dist;
                    let checkY = pixel.y + dy * dist;
                    if (outOfBounds(checkX, checkY)) break;
                    let target = pixelMap[checkX][checkY];
                    if (target) {
                        if (target.element === "bawee") {
                            let spawnX = pixel.x + dx;
                            let spawnY = pixel.y + dy;
                            if (!outOfBounds(spawnX, spawnY) && isEmpty(spawnX, spawnY)) {
                                createPixel("laser", spawnX, spawnY);
                                let beam = pixelMap[spawnX][spawnY];
                                if (beam) {
                                    beam.vx = dx * 2;
                                    beam.vy = dy * 2;
                                }
                            }
                        }
                        break;
                    }
                }
            }
        }
    }
};

// 2. BAWEE (Flies in the air, releases stench, kills plants, drops dust & algae over water!)
elements.bawee = {
    color: ["#5c6b3c", "#46522d", "#6e7f49"],
    behavior: [
        "M2%12|CR:stench%3|M2%12",
        "M2%20|XX|M2%20",
        "M2%12|M2%8|M2%12"
    ],
    category: "life",
    state: "solid",
    density: 200,
    tempHigh: 110,
    stateHigh: "cooked_meat",
    tempLow: -15,
    stateLow: "frozen_meat",
    burn: 60,
    burnTime: 70,
    burnInto: "ash",
    breakInto: "blood",
    reactions: {
        "plant": { elem2: "dead_plant", chance: 0.7 },
        "grass": { elem2: "dirt", chance: 0.6 },
        "sapling": { elem2: "dead_plant", chance: 0.8 },
        "vine": { elem2: "dead_plant", chance: 0.7 },
        "flower_seed": { elem2: "dead_plant", chance: 0.7 },
        "laser": { elem1: "blood", elem2: null }
    },
    tick: function(pixel) {
        // Hover and buzz around in the air
        if (Math.random() < 0.3) {
            let dx = Math.floor(Math.random() * 3) - 1;
            let dy = Math.floor(Math.random() * 3) - 1;
            tryMove(pixel, pixel.x + dx, pixel.y + dy);
        }

        // Wilt plants right beneath it
        if (Math.random() < 0.2 && !outOfBounds(pixel.x, pixel.y + 1)) {
            let below = pixelMap[pixel.x][pixel.y + 1];
            if (below) {
                if (below.element === "grass") changePixel(below, "dirt");
                else if (below.element === "plant") changePixel(below, "dead_plant");
            }
        }

        // Scan downward: if flying over water, drop dust and algae!
        if (Math.random() < 0.08) {
            const waterTypes = ["water", "salt_water", "sugar_water", "dirty_water"];
            for (let dist = 1; dist <= 30; dist++) {
                let checkY = pixel.y + dist;
                if (outOfBounds(pixel.x, checkY)) break;
                let below = pixelMap[pixel.x][checkY];
                if (below) {
                    if (waterTypes.includes(below.element)) {
                        let dropY = pixel.y + 1;
                        if (!outOfBounds(pixel.x, dropY) && isEmpty(pixel.x, dropY)) {
                            let dropElem = Math.random() < 0.5 ? "dust" : "algae";
                            createPixel(dropElem, pixel.x, dropY);
                        }
                    }
                    break; // Stop scanning if it hits solid ground/ceiling first
                }
            }
        }
    }
};

// 3. GHAST (Fixed with global lock: spawns strictly 5 pixels per click!)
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
        if (spawningGhast) return;
        spawningGhast = true;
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
        spawningGhast = false;
    },
    tick: function(pixel) {
        if (Math.random() < 0.35) {
            let dx = Math.floor(Math.random() * 3) - 1;
            let dy = Math.floor(Math.random() * 3) - 1;
            if (pixel.y > height * 0.55 && Math.random() < 0.6) dy = -1;
            tryMove(pixel, pixel.x + dx, pixel.y + dy);
        }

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
