elements.mustard = {
    color: "#FFDB58",
    behavior: behaviors.LIQUID,
    category: "food",
    state: "liquid",
    viscosity: 1000,
    reactions: {
        "bread": { elem1: null, elem2: "toast" },
        "fire": { elem1: "smoke", tempMin: 200 },
        "honey": { elem1: "honey_mustard", elem2: "honey_mustard", chance: 0.25 }
    }
};

elements.honey_mustard = {
    color: ["#E8B84B", "#D9A438"],
    behavior: behaviors.LIQUID,
    category: "food",
    state: "liquid",
    viscosity: 2500
};
