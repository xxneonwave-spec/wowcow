// Global lock so Ghast spawns strictly 5 pixels per click
let spawningGhast = false;

// 1. CLEANIE (Jumps, swims, purifies, shoots Bawees, and picks up STAFFs to fly!)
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
        // Pick up a Staff to become a flying Staff Cleanie!
        "staff": { elem1: "staff_cleanie", elem2: null },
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
        const waterTypes = ["water", "salt_water", "sugar_water", "dirty_water"];

        // 1. SWIMMING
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
            if (!tryMove(pixel, pixel.x + swimDir, pixel.y - 1)) {
                tryMove(pixel, pixel.x, pixel.y - 1);
            }
        }

        // 2. JUMPING
        if (!inWater && Math.random() < 0.3) {
            let dir = Math.random() < 0.5 ? -1 : 1;
            let frontX = pixel.x + dir;
            if (!outOfBounds(frontX, pixel.y) && !isEmpty(frontX, pixel.y)) {
                if (!outOfBounds(frontX, pixel.y - 1) && isEmpty(frontX, pixel.y - 1) && isEmpty(pixel.x, pixel.y - 1)) {
                    tryMove(pixel, frontX, pixel.y - 1);
                } else if (!outOfBounds(frontX, pixel.y - 2) && isEmpty(frontX, pixel.y - 2) && isEmpty(pixel.x, pixel.y - 1) && isEmpty(pixel.x, pixel.y - 2)) {
                    tryMove(pixel, frontX, pixel.y - 2);
                }
            }
        }

        // 3. PLANT CARE
        if (Math.random() < 0.15 && !outOfBounds(pixel.x, pixel.y + 1)) {
            let below = pixelMap[pixel.x][pixel.y + 1];
            if (below) {
                if (below.element === "dirt") changePixel(below, "grass");
                else if (below.element === "dead_plant") changePixel(below, "plant");
            }
        }

        // 4. COMBAT: Shoot Bawees
        if (Math.random() < 0.25) {
            const dirs = [[-1, 0], [1, 0], [-1, -1], [1, -1]];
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

// 2. STAFF & STAFF CLEANIE (Rides the staff in the sky and shoots Ghasts & Bawees)
elements.staff = {
    color: ["#d4af37", "#8b5a2b", "#f7e08b"],
    behavior: [
        "XX|XX|XX",
        "XX|XX|XX",
        "XX|M1|XX"
    ],
    category: "weapons",
    state: "solid",
    density: 900,
    tempHigh: 600,
    stateHigh: "ash",
    reactions: {
        "cleanie": { elem1: "staff_cleanie", elem2: null }
    }
};

elements.staff_cleanie = {
    color: ["#f5d08a", "#e8b89a", "#ffe699"],
    behavior: [
        "M2%15|M2%10|M2%15",
        "M2%25|XX|M2%25",
        "M2%15|M2%8|M2%15"
    ],
    category: "life",
    state: "solid",
    density: 300,
    tempHigh: 120,
    stateHigh: "staff",
    burn: 30,
    burnTime: 80,
    burnInto: "staff",
    breakInto: "staff",
    reactions: {
        "dirty_water": { elem2: "water", chance: 0.8 },
        "stench": { elem2: null, chance: 0.5 },
        "acid": { elem1: "staff" },
        "lava": { elem1: "staff" }
    },
    tick: function(pixel) {
        // Fly and soar through the sky
        if (Math.random() < 0.45) {
            let dx = Math.floor(Math.random() * 3) - 1;
            let dy = Math.floor(Math.random() * 3) - 1;
            if (pixel.y > height * 0.6 && Math.random() < 0.65) dy = -1;
            tryMove(pixel, pixel.x + dx, pixel.y + dy);
        }

        // Aim in all 8 directions to blast Ghasts and Bawees!
        if (Math.random() < 0.35) {
            const dirs = [
                [-1, 0], [1, 0], [0, -1], [0, 1],
                [-1, -1], [1, -1], [-1, 1], [1, 1]
            ];
            for (let [dx, dy] of dirs) {
                for (let dist = 1; dist <= 30; dist++) {
                    let checkX = pixel.x + dx * dist;
                    let checkY = pixel.y + dy * dist;
                    if (outOfBounds(checkX, checkY)) break;
                    let target = pixelMap[checkX][checkY];
                    if (target) {
                        if (target.element === "ghast" || target.element === "bawee") {
                            let spawnX = pixel.x + dx;
                            let spawnY = pixel.y + dy;
                            if (!outOfBounds(spawnX, spawnY) && isEmpty(spawnX, spawnY)) {
                                createPixel("laser", spawnX, spawnY);
                                let beam = pixelMap[spawnX][spawnY];
                                if (beam) {
                                    beam.vx = dx * 3;
                                    beam.vy = dy * 3;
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

// 3. BAWEE (Flies, releases stench, kills plants, drops dust & algae over water)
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
        if (Math.random() < 0.3) {
            let dx = Math.floor(Math.random() * 3) - 1;
            let dy = Math.floor(Math.random() * 3) - 1;
            tryMove(pixel, pixel.x + dx, pixel.y + dy);
        }

        if (Math.random() < 0.2 && !outOfBounds(pixel.x, pixel.y + 1)) {
            let below = pixelMap[pixel.x][pixel.y + 1];
            if (below) {
                if (below.element === "grass") changePixel(below, "dirt");
                else if (below.element === "plant") changePixel(below, "dead_plant");
            }
        }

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
                    break;
                }
            }
        }
    }
};

// 4. GHAST (Fixed 5-pixel spawn, flies & shoots heat_ray downward, dies to lasers)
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
    reactions: {
        "laser": { elem1: "ash", elem2: null }
    },
    onPlace: function(pixel) {
        if (spawningGhast) return;
        spawningGhast = true;
        const offsets = [[0, -1], [-1, 0], [1, 0], [0, 1]];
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

// 5. RIFT & RIFT2 (Purely two-way teleport portals)
function handleRiftTeleport(pixel, targetRiftName) {
    const neighbors = [[0, -1], [0, 1], [-1, 0], [1, 0]];
    let exits = [];
    for (let x = 0; x < width; x++) {
        for (let y = 0; y < height; y++) {
            if (pixelMap[x][y] && pixelMap[x][y].element === targetRiftName) {
                exits.push(pixelMap[x][y]);
            }
        }
    }
    if (exits.length === 0) return;

    for (let [dx, dy] of neighbors) {
        let nx = pixel.x + dx;
        let ny = pixel.y + dy;
        if (outOfBounds(nx, ny)) continue;
        let traveler = pixelMap[nx][ny];
        if (!traveler) continue;
        if (traveler.element === "rift" || traveler.element === "rift2") continue;
        if (traveler.tpCooldown && pixelTicks - traveler.tpCooldown < 15) continue;

        let dest = exits[Math.floor(Math.random() * exits.length)];
        for (let [edx, edy] of neighbors) {
            let tx = dest.x + edx;
            let ty = dest.y + edy;
            if (!outOfBounds(tx, ty) && isEmpty(tx, ty)) {
                movePixel(traveler, tx, ty);
                traveler.tpCooldown = pixelTicks;
                break;
            }
        }
    }
}

elements.rift = {
    color: ["#7b2cbf", "#9d4edd", "#5a189a", "#c77dff"],
    behavior: behaviors.WALL,
    category: "special",
    state: "solid",
    density: 99999,
    hardness: 1,
    glow: true,
    emit: true,
    tick: function(pixel) {
        handleRiftTeleport(pixel, "rift2");
    }
};

elements.rift2 = {
    color: ["#00b4d8", "#0077b6", "#48cae4", "#90e0ef"],
    behavior: behaviors.WALL,
    category: "special",
    state: "solid",
    density: 99999,
    hardness: 1,
    glow: true,
    emit: true,
    tick: function(pixel) {
        handleRiftTeleport(pixel, "rift");
    }
};

// 6. BRIGHT RADIAL-GLOWING STAR ELEMENT + REAL STAR SPAWNERS
elements.star = {
    color: ["#ffffff", "#fff9d6", "#d6f0ff", "#ffe599"],
    behavior: behaviors.WALL,
    category: "special",
    state: "solid",
    temp: 1500,
    density: 99999,
    hardness: 1,
    glow: true,
    emit: true,
    tick: function(pixel) {
        if (Math.random() < 0.12) {
            const palette = pixel.starPalette || ["#ffffff", "#fff9d6", "#d6f0ff", "#ffe599"];
            pixel.color = palette[Math.floor(Math.random() * palette.length)];
        }
    }
};

const starCatalog = {
    rigel:      { color: ["#a8d5ff", "#cbe6ff", "#82c0ff"], rgb: "130, 192, 255", temp: 3000 },
    betelgeuse: { color: ["#ff5722", "#ff7043", "#d84315"], rgb: "255, 87, 34",   temp: 2200 },
    bellatrix:  { color: ["#b3dcff", "#d6ecff", "#99ccff"], rgb: "153, 204, 255", temp: 2800 },
    sirius:     { color: ["#ffffff", "#e6f5ff", "#ccebff"], rgb: "220, 242, 255", temp: 2600 },
    vega:       { color: ["#d9f0ff", "#ffffff", "#b8e2ff"], rgb: "184, 226, 255", temp: 2600 },
    polaris:    { color: ["#fff7cc", "#ffeb99", "#ffffff"], rgb: "255, 235, 153", temp: 2400 },
    antares:    { color: ["#ff3d00", "#ff6e40", "#bf360c"], rgb: "255, 61, 0",    temp: 2100 },
    altair:     { color: ["#f2f9ff", "#ffffff", "#d9edff"], rgb: "217, 237, 255", temp: 2500 }
};

for (let [starName, info] of Object.entries(starCatalog)) {
    elements[starName] = {
        color: info.color,
        behavior: behaviors.WALL,
        category: "special",
        state: "solid",
        temp: info.temp,
        density: 99999,
        hardness: 1,
        glow: true,
        emit: true,
        tick: function(pixel) {
            if (Math.random() < 0.18) {
                const offsets = [
                    [-1, -1], [0, -1], [1, -1],
                    [-1, 0],           [1, 0],
                    [-1, 1],  [0, 1],  [1, 1]
                ];
                let [dx, dy] = offsets[Math.floor(Math.random() * offsets.length)];
                let sx = pixel.x + dx;
                let sy = pixel.y + dy;
                if (!outOfBounds(sx, sy) && isEmpty(sx, sy)) {
                    createPixel("star", sx, sy);
                    let spawnedStar = pixelMap[sx][sy];
                    if (spawnedStar) {
                        spawnedStar.starPalette = info.color;
                        spawnedStar.starRgb = info.rgb;
                        spawnedStar.color = info.color[Math.floor(Math.random() * info.color.length)];
                    }
                }
            }
        }
    };
}

// Per-pixel radial light bloom using renderEachPixel so stars visibly GLOW!
if (typeof renderEachPixel === "function") {
    renderEachPixel(function(pixel, ctx) {
        let rgb = null;
        let isCore = false;

        if (pixel.element === "star") {
            rgb = pixel.starRgb || "255, 248, 214";
        } else if (starCatalog[pixel.element]) {
            rgb = starCatalog[pixel.element].rgb;
            isCore = true;
        } else {
            return;
        }

        let ps = typeof pixelSize !== "undefined" ? pixelSize : 6;
        let cx = (pixel.x + 0.5) * ps;
        let cy = (pixel.y + 0.5) * ps;
        let radius = isCore ? ps * 5.5 : ps * 2.8;

        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        let grad = ctx.createRadialGradient(cx, cy, ps * 0.2, cx, cy, radius);
        grad.addColorStop(0, "rgba(" + rgb + ", " + (isCore ? "0.75" : "0.45") + ")");
        grad.addColorStop(0.45, "rgba(" + rgb + ", " + (isCore ? "0.30" : "0.15") + ")");
        grad.addColorStop(1, "rgba(" + rgb + ", 0)");
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(cx, cy, radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    });
}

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
