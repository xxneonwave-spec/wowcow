// Global lock so Ghast spawns strictly one unified ghost shape per click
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
        "magma": { elem1: "cooked_meat" },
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
        "magma": { elem1: "staff" }
    },
    tick: function(pixel) {
        if (Math.random() < 0.45) {
            let dx = Math.floor(Math.random() * 3) - 1;
            let dy = Math.floor(Math.random() * 3) - 1;
            if (pixel.y > height * 0.6 && Math.random() < 0.65) dy = -1;
            tryMove(pixel, pixel.x + dx, pixel.y + dy);
        }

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

// 4. GHAST (Rounded ghost head in front with a flowing tail behind that ripples smoothly & flips when turning around!)
const GHAST_HEAD = [
    [0, -1], [1, -1], [2, -1],
    [-1, 0], [0, 0], [1, 0], [2, 0], [3, 0],
    [0, 1], [1, 1], [2, 1], [3, 1],
    [1, 2], [2, 2], [3, 2]
];

const GHAST_TAILS = [
    // Frame 0: tail flowing straight back
    [[-1, 1], [-2, 1], [-3, 1], [-4, 1]],
    // Frame 1: gentle upward wave
    [[-1, 1], [-2, 0], [-3, 0], [-4, -1]],
    // Frame 2: tail flowing straight back
    [[-1, 1], [-2, 1], [-3, 1], [-4, 1]],
    // Frame 3: gentle downward wave
    [[-1, 1], [-2, 2], [-3, 2], [-4, 2]]
];

function rebuildGhastShape(core, targetX, targetY, dir, frameIdx) {
    let baseShape = [...GHAST_HEAD, ...GHAST_TAILS[frameIdx % GHAST_TAILS.length]];
    let desiredOffsets = baseShape.map(([ox, oy]) => [ox * dir, oy]);
    let oldParts = (core.ghastParts || []).filter(p =>
        p && !outOfBounds(p.x, p.y) && pixelMap[p.x][p.y] === p && p.element === "ghast"
    );
    if (oldParts.length === 0) return false;

    let oldSet = new Set(oldParts);
    let targetCoords = desiredOffsets.map(([ox, oy]) => [targetX + ox, targetY + oy]);

    // Check that every target cell is in bounds and either empty or currently part of this ghast
    for (let [nx, ny] of targetCoords) {
        if (outOfBounds(nx, ny)) return false;
        let occ = pixelMap[nx][ny];
        if (occ && !oldSet.has(occ)) return false;
    }

    // Save colors from existing parts so shading stays consistent
    let colors = oldParts.map(p => p.color);
    let coreColor = core.color;

    // Clear all non-core parts temporarily
    for (let p of oldParts) {
        if (p !== core) {
            deletePixel(p.x, p.y);
        }
    }

    // Move the core pixel to its new position
    if (core.x !== targetX || core.y !== targetY) {
        movePixel(core, targetX, targetY);
    }
    core.color = coreColor;

    // Recreate the remaining shape pixels around the core in the new direction/frame
    spawningGhast = true;
    let newParts = [core];
    let colorIdx = 0;
    for (let [nx, ny] of targetCoords) {
        if (nx === core.x && ny === core.y) continue;
        if (isEmpty(nx, ny)) {
            createPixel("ghast", nx, ny);
            let part = pixelMap[nx][ny];
            if (part) {
                part.isGhastCore = false;
                part.color = colors[colorIdx % colors.length];
                newParts.push(part);
                colorIdx++;
            }
        }
    }
    spawningGhast = false;

    core.ghastParts = newParts;
    core.ghastDir = dir;
    core.ghastFrame = frameIdx;
    return true;
}

elements.ghast = {
    color: ["#e6e6e6", "#dcdcdc", "#d0d0d0", "#ebe5df"],
    behavior: behaviors.WALL,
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

        pixel.isGhastCore = true;
        pixel.ghastDir = 1; // 1 = facing right, -1 = facing left
        pixel.ghastFrame = 0;
        pixel.ghastTick = 0;
        pixel.ghastParts = [pixel];

        let initialShape = [...GHAST_HEAD, ...GHAST_TAILS[0]];
        for (let [dx, dy] of initialShape) {
            if (dx === 0 && dy === 0) continue;
            let nx = pixel.x + dx;
            let ny = pixel.y + dy;
            if (!outOfBounds(nx, ny) && isEmpty(nx, ny)) {
                createPixel("ghast", nx, ny);
                let part = pixelMap[nx][ny];
                if (part) {
                    part.isGhastCore = false;
                    pixel.ghastParts.push(part);
                }
            }
        }

        spawningGhast = false;
    },
    tick: function(pixel) {
        if (!pixel.isGhastCore) return;

        pixel.ghastParts = (pixel.ghastParts || []).filter(p =>
            p && !outOfBounds(p.x, p.y) && pixelMap[p.x][p.y] === p && p.element === "ghast"
        );
        if (pixel.ghastParts.length === 0) return;

        pixel.ghastTick = (pixel.ghastTick || 0) + 1;
        let dir = pixel.ghastDir || 1;
        let frame = pixel.ghastFrame || 0;

        // Smoothly ripple the tail every 4 ticks
        let nextFrame = pixel.ghastTick % 4 === 0 ? (frame + 1) % GHAST_TAILS.length : frame;

        if (Math.random() < 0.45) {
            // Keep flying in current horizontal direction, occasionally turning around
            if (Math.random() < 0.08) {
                dir = -dir;
            }
            let moveX = dir;
            let moveY = Math.random() < 0.35 ? (Math.random() < 0.5 ? -1 : 1) : 0;
            if (pixel.y > height * 0.55 && Math.random() < 0.6) moveY = -1;

            // Try moving forward; if blocked by wall/edge, turn around!
            if (!rebuildGhastShape(pixel, pixel.x + moveX, pixel.y + moveY, dir, nextFrame)) {
                let flippedDir = -dir;
                rebuildGhastShape(pixel, pixel.x, pixel.y, flippedDir, nextFrame);
            }
        } else if (nextFrame !== frame) {
            rebuildGhastShape(pixel, pixel.x, pixel.y, dir, nextFrame);
        }

        // Shoot heat_ray downward from below the ghost
        if (Math.random() < 0.05) {
            let fireX = pixel.x + dir * 2;
            let fireY = pixel.y + 3;
            if (!outOfBounds(fireX, fireY) && isEmpty(fireX, fireY)) {
                createPixel("heat_ray", fireX, fireY);
                let ray = pixelMap[fireX][fireY];
                if (ray) {
                    ray.vx = 0;
                    ray.vy = 2;
                }
            }
        }
    }
};

// 5. WEMMBU (Flying human who drops explosions, earthquakes, and rarely The Orbital Strike Cannon!)
elements.wemmbu = {
    name: "Wemmbu",
    color: ["#9333ea", "#a855f7", "#f3c69f", "#3b0764"],
    behavior: [
        "M2%15|M2%10|M2%15",
        "M2%25|XX|M2%25",
        "M2%15|M2%8|M2%15"
    ],
    category: "life",
    state: "solid",
    density: 400,
    tempHigh: 150,
    stateHigh: "cooked_meat",
    tempLow: -20,
    stateLow: "frozen_meat",
    burn: 30,
    burnTime: 90,
    burnInto: "cooked_meat",
    breakInto: "blood",
    tick: function(pixel) {
        if (Math.random() < 0.45) {
            let dx = Math.floor(Math.random() * 3) - 1;
            let dy = Math.floor(Math.random() * 3) - 1;
            if (pixel.y > height * 0.45 && Math.random() < 0.7) dy = -1;
            tryMove(pixel, pixel.x + dx, pixel.y + dy);
        }

        let dropY = pixel.y + 4;
        if (outOfBounds(pixel.x, dropY) || !isEmpty(pixel.x, dropY)) return;

        let roll = Math.random();
        if (roll < 0.0015) {
            createPixel("orbital_strike_cannon", pixel.x, dropY);
        } else if (roll < 0.0095) {
            createPixel("earthquake_bomb", pixel.x, dropY);
        } else if (roll < 0.0345) {
            createPixel("wemmbu_bomb", pixel.x, dropY);
        }
    }
};

elements.wemmbu_bomb = {
    color: ["#1f2937", "#ef4444", "#f97316"],
    behavior: [
        "XX|XX|XX",
        "XX|XX|XX",
        "M2|M1|M2"
    ],
    category: "weapons",
    state: "solid",
    density: 3000,
    tick: function(pixel) {
        if (!outOfBounds(pixel.x, pixel.y + 1) && !isEmpty(pixel.x, pixel.y + 1)) {
            explodeAt(pixel.x, pixel.y, 7, "fire");
            deletePixel(pixel.x, pixel.y);
        }
    }
};

elements.earthquake_bomb = {
    color: ["#78350f", "#b45309", "#f59e0b"],
    behavior: [
        "XX|XX|XX",
        "XX|XX|XX",
        "M2|M1|M2"
    ],
    category: "weapons",
    state: "solid",
    density: 4000,
    tick: function(pixel) {
        if (!outOfBounds(pixel.x, pixel.y + 1) && !isEmpty(pixel.x, pixel.y + 1)) {
            let cx = pixel.x;
            let cy = pixel.y;
            deletePixel(cx, cy);

            let radius = 18;
            for (let dx = -radius; dx <= radius; dx++) {
                for (let dy = -radius; dy <= radius; dy++) {
                    let dist = Math.hypot(dx, dy);
                    if (dist > radius) continue;
                    let nx = cx + dx;
                    let ny = cy + dy;
                    if (outOfBounds(nx, ny)) continue;
                    let p = pixelMap[nx][ny];
                    if (!p) continue;

                    if (Math.abs(dx) <= 2 && dy > 0 && Math.random() < 0.7) {
                        deletePixel(nx, ny);
                    } else if (Math.random() < 0.45 && p.element !== "rift" && p.element !== "rift2") {
                        let jumpY = ny - (2 + Math.floor(Math.random() * 5));
                        let jumpX = nx + (Math.floor(Math.random() * 5) - 2);
                        if (!outOfBounds(jumpX, jumpY) && isEmpty(jumpX, jumpY)) {
                            movePixel(p, jumpX, jumpY);
                        }
                    }
                }
            }
        }
    }
};

// 6. TEN, THE WORLD DESTROYER, PARROT, AND FLAMEFRAGS!
function moveHeroToward(pixel, targetX, targetY) {
    for (let step = 0; step < 2; step++) {
        let dx = Math.sign(targetX - pixel.x);
        let dy = Math.sign(targetY - pixel.y);
        let nx = pixel.x + dx;
        let ny = pixel.y + dy;

        if (!outOfBounds(nx, ny)) {
            if (isEmpty(nx, ny)) {
                movePixel(pixel, nx, ny);
            } else {
                let altY = pixel.y - 1;
                if (!outOfBounds(pixel.x, altY) && isEmpty(pixel.x, altY)) {
                    movePixel(pixel, pixel.x, altY);
                }
            }
        }
    }
}

elements.ten = {
    name: "Ten",
    color: ["#0f172a", "#dc2626", "#f59e0b", "#f8fafc"],
    behavior: [
        "M2%10|M2%8|M2%10",
        "M2%15|XX|M2%15",
        "M2%10|M2%8|M2%10"
    ],
    category: "life",
    state: "solid",
    density: 500,
    tempHigh: 150,
    stateHigh: "cooked_meat",
    tempLow: -20,
    stateLow: "frozen_meat",
    burn: 30,
    burnTime: 90,
    burnInto: "cooked_meat",
    breakInto: "blood",
    tick: function(pixel) {
        pixel.age = (pixel.age || 0) + 1;

        // If Parrot and FlameFrags haven't talked Ten down yet, hover in the sky
        if (!pixel.convinced) {
            if (Math.random() < 0.35) {
                let dx = Math.floor(Math.random() * 3) - 1;
                let dy = Math.floor(Math.random() * 3) - 1;
                if (pixel.y > height * 0.5 && Math.random() < 0.6) dy = -1;
                tryMove(pixel, pixel.x + dx, pixel.y + dy);
            }

            // Drop THE WORLD DESTROYER strictly ONCE!
            if (!pixel.hasDropped && pixel.age >= 15) {
                let dropY = pixel.y + 3;
                if (!outOfBounds(pixel.x, dropY) && isEmpty(pixel.x, dropY)) {
                    createPixel("world_destroyer", pixel.x, dropY);
                    pixel.hasDropped = true;

                    // Summon Parrot (from left) and FlameFrags (from right) to confront Ten!
                    let parrotX = 2;
                    let flameX = width - 3;
                    let spawnY = Math.max(2, pixel.y - 8);
                    if (!outOfBounds(parrotX, spawnY) && isEmpty(parrotX, spawnY)) {
                        createPixel("parrot", parrotX, spawnY);
                    }
                    if (!outOfBounds(flameX, spawnY) && isEmpty(flameX, spawnY)) {
                        createPixel("flamefrags", flameX, spawnY);
                    }
                }
            }
            return;
        }

        // Once Parrot and FlameFrags convince Ten, Ten flies down to disarm The World Destroyer into nothing!
        let bomb = null;
        for (let x = 0; x < width && !bomb; x++) {
            for (let y = 0; y < height; y++) {
                if (pixelMap[x][y] && pixelMap[x][y].element === "world_destroyer") {
                    bomb = pixelMap[x][y];
                    break;
                }
            }
        }

        if (bomb) {
            moveHeroToward(pixel, bomb.x, bomb.y - 1);
            if (Math.hypot(bomb.x - pixel.x, bomb.y - pixel.y) <= 2.5) {
                let bx = bomb.x;
                let by = bomb.y;
                deletePixel(bx, by);
                if (!outOfBounds(bx, by - 1) && isEmpty(bx, by - 1)) {
                    createPixel("electric", bx, by - 1);
                }
            }
        } else if (Math.random() < 0.3) {
            let dx = Math.floor(Math.random() * 3) - 1;
            let dy = Math.floor(Math.random() * 3) - 1;
            tryMove(pixel, pixel.x + dx, pixel.y + dy);
        }
    }
};

elements.world_destroyer = {
    name: "The World Destroyer",
    color: ["#090d16", "#ff0055", "#7f1d1d", "#facc15"],
    behavior: [
        "XX|XX|XX",
        "XX|XX|XX",
        "XX|M1|XX"
    ],
    category: "weapons",
    state: "solid",
    density: 12000,
    hardness: 1,
    glow: true,
    emit: true,
    tick: function(pixel) {
        pixel.fuse = (pixel.fuse || 0) + 1;

        if (pixel.fuse % 8 === 0 && !outOfBounds(pixel.x, pixel.y - 1) && isEmpty(pixel.x, pixel.y - 1)) {
            createPixel("electric", pixel.x, pixel.y - 1);
        }

        // If someone placed The World Destroyer manually without Ten, summon Parrot & FlameFrags to disarm it
        if (pixel.fuse === 25) {
            let parrotExists = false;
            let flameExists = false;
            for (let x = 0; x < width; x++) {
                for (let y = 0; y < height; y++) {
                    let p = pixelMap[x][y];
                    if (!p) continue;
                    if (p.element === "parrot") parrotExists = true;
                    if (p.element === "flamefrags") flameExists = true;
                }
            }
            if (!parrotExists && isEmpty(2, 2)) createPixel("parrot", 2, 2);
            if (!flameExists && isEmpty(width - 3, 2)) createPixel("flamefrags", width - 3, 2);
        }

        if (pixel.fuse >= 220) {
            explodeAt(pixel.x, pixel.y, Math.min(60, Math.floor(width * 0.5)), "plasma");
            deletePixel(pixel.x, pixel.y);
        }
    }
};

elements.parrot = {
    name: "Parrot",
    color: ["#ef4444", "#22c55e", "#3b82f6", "#facc15"],
    behavior: [
        "M2%10|M2%8|M2%10",
        "M2%15|XX|M2%15",
        "M2%10|M2%8|M2%10"
    ],
    category: "life",
    state: "solid",
    density: 350,
    tempHigh: 150,
    stateHigh: "cooked_meat",
    burn: 30,
    burnTime: 80,
    burnInto: "cooked_meat",
    breakInto: "blood",
    tick: function(pixel) {
        // Look for an unconvinced Ten first, otherwise look for an active World Destroyer
        let tenTarget = null;
        let bombTarget = null;
        for (let x = 0; x < width; x++) {
            for (let y = 0; y < height; y++) {
                let p = pixelMap[x][y];
                if (!p) continue;
                if (p.element === "ten" && !p.convinced) tenTarget = p;
                if (p.element === "world_destroyer") bombTarget = p;
            }
        }

        if (tenTarget) {
            moveHeroToward(pixel, tenTarget.x - 2, tenTarget.y);
            if (Math.hypot(tenTarget.x - pixel.x, tenTarget.y - pixel.y) <= 4) {
                tenTarget.convinced = true;
            }
        } else if (bombTarget) {
            moveHeroToward(pixel, bombTarget.x - 2, bombTarget.y - 1);
            // Parrot deletes The World Destroyer into nothing!
            if (Math.hypot(bombTarget.x - pixel.x, bombTarget.y - pixel.y) <= 2.5) {
                let bx = bombTarget.x;
                let by = bombTarget.y;
                deletePixel(bx, by);
                if (!outOfBounds(bx, by - 1) && isEmpty(bx, by - 1)) {
                    createPixel("electric", bx, by - 1);
                }
            }
        } else if (Math.random() < 0.45) {
            let dx = Math.floor(Math.random() * 3) - 1;
            let dy = Math.floor(Math.random() * 3) - 1;
            if (pixel.y > height * 0.45 && Math.random() < 0.65) dy = -1;
            tryMove(pixel, pixel.x + dx, pixel.y + dy);
        }
    }
};

elements.flamefrags = {
    name: "FlameFrags",
    color: ["#ff4500", "#ff8c00", "#ffd700", "#1f2937"],
    behavior: [
        "M2%10|M2%8|M2%10",
        "M2%15|XX|M2%15",
        "M2%10|M2%8|M2%10"
    ],
    category: "life",
    state: "solid",
    density: 380,
    tempHigh: 500,
    stateHigh: "fire",
    burn: 10,
    burnTime: 100,
    burnInto: "ash",
    breakInto: "blood",
    tick: function(pixel) {
        let tenTarget = null;
        let bombTarget = null;
        for (let x = 0; x < width; x++) {
            for (let y = 0; y < height; y++) {
                let p = pixelMap[x][y];
                if (!p) continue;
                if (p.element === "ten" && !p.convinced) tenTarget = p;
                if (p.element === "world_destroyer") bombTarget = p;
            }
        }

        if (tenTarget) {
            moveHeroToward(pixel, tenTarget.x + 2, tenTarget.y);
            if (Math.hypot(tenTarget.x - pixel.x, tenTarget.y - pixel.y) <= 4) {
                tenTarget.convinced = true;
            }
        } else if (bombTarget) {
            moveHeroToward(pixel, bombTarget.x + 2, bombTarget.y - 1);
            // FlameFrags deletes The World Destroyer into nothing!
            if (Math.hypot(bombTarget.x - pixel.x, bombTarget.y - pixel.y) <= 2.5) {
                let bx = bombTarget.x;
                let by = bombTarget.y;
                deletePixel(bx, by);
                if (!outOfBounds(bx, by - 1) && isEmpty(bx, by - 1)) {
                    createPixel("electric", bx, by - 1);
                }
            }
        } else if (Math.random() < 0.45) {
            let dx = Math.floor(Math.random() * 3) - 1;
            let dy = Math.floor(Math.random() * 3) - 1;
            if (pixel.y > height * 0.45 && Math.random() < 0.65) dy = -1;
            tryMove(pixel, pixel.x + dx, pixel.y + dy);
        }
    }
};

// 7. RIFT & RIFT2 (Two-way teleport portals)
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

// 8. THE ORBITAL STRIKE CANNON (Uses real "magma" — zero UNKNOWN elements!)
elements.orbital_beam = {
    color: ["#ffffff", "#e0f7ff", "#70e1ff", "#00b4d8"],
    behavior: behaviors.WALL,
    category: "weapons",
    state: "gas",
    temp: 9500,
    density: 0.01,
    glow: true,
    emit: true,
    tick: function(pixel) {
        for (let dx = -2; dx <= 2; dx++) {
            for (let dy = -1; dy <= 1; dy++) {
                let nx = pixel.x + dx;
                let ny = pixel.y + dy;
                if (outOfBounds(nx, ny)) continue;
                let target = pixelMap[nx][ny];
                if (target && target.element !== "orbital_beam") {
                    target.temp = 9500;
                    if (Math.random() < 0.7) {
                        if (["water", "salt_water", "sugar_water", "dirty_water"].includes(target.element)) {
                            changePixel(target, "steam");
                        } else if (["sand", "dirt", "grass", "stone", "gravel", "mud"].includes(target.element)) {
                            changePixel(target, Math.random() < 0.65 ? "magma" : "plasma");
                        } else {
                            changePixel(target, "plasma");
                        }
                    }
                }
            }
        }
        pixel.life = (pixel.life || 0) + 1;
        if (pixel.life > 18) {
            changePixel(pixel, Math.random() < 0.4 ? "plasma" : "fire");
        }
    }
};

elements.orbital_strike_cannon = {
    name: "The Orbital Strike Cannon",
    color: ["#1e293b", "#38bdf8", "#0284c7", "#f8fafc"],
    behavior: [
        "XX|XX|XX",
        "XX|XX|XX",
        "XX|M1|XX"
    ],
    category: "weapons",
    state: "solid",
    density: 8000,
    hardness: 0.95,
    glow: true,
    tick: function(pixel) {
        pixel.charge = (pixel.charge || 0) + 1;

        if (pixel.charge < 45) {
            if (pixel.charge % 6 === 0 && !outOfBounds(pixel.x, pixel.y - 1) && isEmpty(pixel.x, pixel.y - 1)) {
                createPixel("electric", pixel.x, pixel.y - 1);
            }
            return;
        }

        let targetX = pixel.x;
        let targetY = pixel.y;

        for (let y = 0; y < height; y++) {
            for (let dx = -3; dx <= 3; dx++) {
                let bx = targetX + dx;
                if (outOfBounds(bx, y)) continue;
                let existing = pixelMap[bx][y];
                if (existing) {
                    if (Math.abs(dx) <= 1) {
                        changePixel(existing, "orbital_beam");
                    } else {
                        existing.temp = 9500;
                        changePixel(existing, Math.random() < 0.5 ? "plasma" : "magma");
                    }
                } else if (Math.abs(dx) <= 2) {
                    createPixel("orbital_beam", bx, y);
                }
            }
        }

        let blastRadius = Math.min(48, Math.floor(Math.max(width, height) * 0.42));
        for (let dx = -blastRadius; dx <= blastRadius; dx++) {
            for (let dy = -blastRadius; dy <= blastRadius; dy++) {
                let dist = Math.hypot(dx, dy);
                if (dist > blastRadius) continue;

                let nx = targetX + dx;
                let ny = targetY + dy;
                if (outOfBounds(nx, ny)) continue;

                let p = pixelMap[nx][ny];

                if (dist < blastRadius * 0.42) {
                    if (p) {
                        if (Math.random() < 0.85) {
                            deletePixel(nx, ny);
                            if (Math.random() < 0.35) createPixel("plasma", nx, ny);
                        } else {
                            changePixel(p, "plasma");
                        }
                    } else if (Math.random() < 0.25) {
                        createPixel("plasma", nx, ny);
                    }
                } else if (dist < blastRadius * 0.75) {
                    if (p) {
                        p.temp = 8000;
                        if (["water", "salt_water", "sugar_water", "dirty_water", "ice", "snow"].includes(p.element)) {
                            changePixel(p, "steam");
                        } else if (p.element === "sand") {
                            changePixel(p, "glass");
                        } else if (["dirt", "grass", "stone", "gravel", "mud", "clay", "iron", "steel"].includes(p.element)) {
                            changePixel(p, Math.random() < 0.75 ? "magma" : "fire");
                        } else if (p.element !== "orbital_beam") {
                            changePixel(p, "fire");
                        }
                    } else if (Math.random() < 0.15) {
                        createPixel("fire", nx, ny);
                    }
                } else {
                    if (p) {
                        p.temp = 2500;
                        if (Math.random() < 0.5 && p.element !== "orbital_beam") {
                            let pushX = nx + Math.round((dx / dist) * (4 + Math.random() * 6));
                            let pushY = ny + Math.round((dy / dist) * (4 + Math.random() * 6)) - 3;
                            if (!outOfBounds(pushX, pushY) && isEmpty(pushX, pushY)) {
                                movePixel(p, pushX, pushY);
                            }
                        }
                    } else if (Math.random() < 0.08) {
                        createPixel("smoke", nx, ny);
                    }
                }
            }
        }
    }
};

// 9. STAR -> SUPERNOVA -> NEBULA LIFECYCLE + GLOWING REAL STARS
elements.nebula = {
    color: ["#ff4da6", "#b5179e", "#7209b7", "#4cc9f0", "#f72585", "#ffd166"],
    behavior: [
        "M2%8|M2%6|M2%8",
        "M2%10|XX|M2%10",
        "M2%8|M2%6|M2%8"
    ],
    category: "special",
    state: "gas",
    temp: 400,
    density: 0.2,
    glow: true,
    emit: true,
    tick: function(pixel) {
        if (Math.random() < 0.06 && pixel.nebulaPalette) {
            pixel.color = pixel.nebulaPalette[Math.floor(Math.random() * pixel.nebulaPalette.length)];
        }
    }
};

elements.supernova = {
    color: ["#ffffff", "#fff3b0", "#ff9e00", "#ff006e", "#3a86ff"],
    behavior: behaviors.WALL,
    category: "special",
    state: "gas",
    temp: 9000,
    density: 0.05,
    glow: true,
    emit: true,
    tick: function(pixel) {
        pixel.age = (pixel.age || 0) + 1;
        let palette = pixel.nebulaPalette || ["#ff4da6", "#b5179e", "#7209b7", "#4cc9f0", "#ffd166"];
        let rgb = pixel.starRgb || "255, 220, 180";

        if (pixel.age === 1) {
            let radius = 8;
            for (let dx = -radius; dx <= radius; dx++) {
                for (let dy = -radius; dy <= radius; dy++) {
                    let dist = Math.hypot(dx, dy);
                    if (dist > radius || dist < 1) continue;
                    let nx = pixel.x + dx;
                    let ny = pixel.y + dy;
                    if (outOfBounds(nx, ny)) continue;

                    let existing = pixelMap[nx][ny];
                    if (existing && (existing.element === "star" || starCatalog[existing.element])) {
                        deletePixel(nx, ny);
                    }

                    if (isEmpty(nx, ny) && Math.random() < 0.65) {
                        let elemToMake = dist < 4 ? "plasma" : "nebula";
                        createPixel(elemToMake, nx, ny);
                        let created = pixelMap[nx][ny];
                        if (created && elemToMake === "nebula") {
                            created.nebulaPalette = palette;
                            created.starRgb = rgb;
                            created.color = palette[Math.floor(Math.random() * palette.length)];
                        }
                    }
                }
            }
        }

        if (pixel.age > 6) {
            changePixel(pixel, "nebula");
            pixel.nebulaPalette = palette;
            pixel.starRgb = rgb;
            pixel.color = palette[Math.floor(Math.random() * palette.length)];
        }
    }
};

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
    rigel:      { color: ["#a8d5ff", "#cbe6ff", "#82c0ff"], nebula: ["#4cc9f0", "#4361ee", "#7209b7", "#bde0fe"], rgb: "130, 192, 255", temp: 3000, life: 240 },
    betelgeuse: { color: ["#ff5722", "#ff7043", "#d84315"], nebula: ["#ff0054", "#ff5400", "#ffbd00", "#9b5de5"], rgb: "255, 87, 34",   temp: 2200, life: 200 },
    bellatrix:  { color: ["#b3dcff", "#d6ecff", "#99ccff"], nebula: ["#48cae4", "#3a86ff", "#b5179e", "#caf0f8"], rgb: "153, 204, 255", temp: 2800, life: 230 },
    sirius:     { color: ["#ffffff", "#e6f5ff", "#ccebff"], nebula: ["#90e0ef", "#f72585", "#7209b7", "#ffffff"], rgb: "220, 242, 255", temp: 2600, life: 260 },
    vega:       { color: ["#d9f0ff", "#ffffff", "#b8e2ff"], nebula: ["#4cc9f0", "#f72585", "#ffd166", "#e0fbfc"], rgb: "184, 226, 255", temp: 2600, life: 250 },
    polaris:    { color: ["#fff7cc", "#ffeb99", "#ffffff"], nebula: ["#ffd166", "#f77f00", "#9b5de5", "#fff3b0"], rgb: "255, 235, 153", temp: 2400, life: 280 },
    antares:    { color: ["#ff3d00", "#ff6e40", "#bf360c"], nebula: ["#ff006e", "#fb5607", "#ffbe0b", "#8338ec"], rgb: "255, 61, 0",    temp: 2100, life: 210 },
    altair:     { color: ["#f2f9ff", "#ffffff", "#d9edff"], nebula: ["#00bbf9", "#f15bb5", "#fee440", "#e0fbfc"], rgb: "217, 237, 255", temp: 2500, life: 250 }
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
            pixel.starAge = (pixel.starAge || 0) + 1;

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

            if (pixel.starAge >= info.life) {
                changePixel(pixel, "supernova");
                pixel.nebulaPalette = info.nebula;
                pixel.starRgb = info.rgb;
            }
        }
    };
}

// Per-pixel radial light bloom using renderEachPixel
if (typeof renderEachPixel === "function") {
    renderEachPixel(function(pixel, ctx) {
        let rgb = null;
        let isCore = false;

        if (pixel.element === "star") {
            rgb = pixel.starRgb || "255, 248, 214";
        } else if (pixel.element === "nebula") {
            rgb = pixel.starRgb || "210, 110, 255";
        } else if (pixel.element === "supernova") {
            rgb = "255, 245, 210";
            isCore = true;
        } else if (pixel.element === "orbital_beam") {
            rgb = "112, 225, 255";
            isCore = true;
        } else if (pixel.element === "world_destroyer") {
            rgb = "255, 20, 90";
            isCore = true;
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

// Releases blood when Cleanie, Bawee, Wemmbu, Ten, Parrot, or FlameFrags is erased
if (typeof onPixelDelete === "function") {
    const _oldDelete = onPixelDelete;
    onPixelDelete = function(pixel) {
        const bleeders = ["cleanie", "bawee", "wemmbu", "ten", "parrot", "flamefrags"];
        let shouldBleed = pixel && bleeders.includes(pixel.element);
        let x = pixel ? pixel.x : 0;
        let y = pixel ? pixel.y : 0;
        _oldDelete.apply(this, arguments);
        if (shouldBleed && isEmpty(x, y)) {
            createPixel("blood", x, y);
        }
    };
}
