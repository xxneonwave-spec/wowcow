// UPDATED BAWEE (Now flies/hovers in the air, releases stench, kills plants)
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
        // Still wilts plants if it swoops right over them
        if (Math.random() < 0.2 && !outOfBounds(pixel.x, pixel.y + 1)) {
            let below = pixelMap[pixel.x][pixel.y + 1];
            if (below) {
                if (below.element === "grass") changePixel(below, "dirt");
                else if (below.element === "plant") changePixel(below, "dead_plant");
            }
        }
    }
};

// FIXED GHAST (Spawns strictly 5 pixels per click instead of an infinite storm!)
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
        // Stop extra body pixels from triggering another 5-pixel spawn
        if (pixel.isBody) return;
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
                if (pixelMap[nx][ny]) {
                    pixelMap[nx][ny].isBody = true;
                }
            }
        }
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
