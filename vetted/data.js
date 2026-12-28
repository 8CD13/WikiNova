/* Demo products and brands are invented. Real brand records must only be added with a source for each event. */
const BRANDS = {
  "Fernhill (example)": { events: [{ good: true, year: 2025, weight: 1, title: "Published feeding trials", text: "Invented example of a positive record.", strength: "Strong" }] },
  "Budget Bowl (example)": { events: [{ year: 2025, weight: .8, title: "Product recall", text: "Invented example of a recent recall." }] },
  "Old Mill (example)": {
    changes: [{ year: 2023, what: "New owner" }],
    events: [{ year: 2019, weight: 1, title: "Product recall", text: "Invented example of an old recall." }]
  }
};

const DEMOS = {
  "demo-1": { name: "Fernhill Chicken and Brown Rice (example)", brandName: "Fernhill (example)", complete: true, verified: true, protein: 26, fat: 15, moisture: 8,
    ingredients: "Chicken (45%), brown rice (25%), oats (12%), chicken fat (8%), beet pulp (4%), salmon oil (2%), minerals", claims: ["Vet formulated"] },
  "demo-2": { name: "Old Mill Natural Country Dinner (example)", brandName: "Old Mill (example)", complete: true, protein: 22, fat: 10, moisture: 9,
    ingredients: "Cereals, meat and animal derivatives (including 4% beef), derivatives of vegetable origin, minerals, oils and fats", claims: ["With beef", "No artificial flavours"] },
  "demo-3": { name: "Budget Bowl Premium Gravy Chunks (example)", brandName: "Budget Bowl (example)", complete: true, protein: 2.5, fat: .8, moisture: 82,
    ingredients: "Meat and animal derivatives, cereals, derivatives of vegetable origin, various sugars, minerals, colourants", claims: ["Meaty", "Dogs love it"] },
  "demo-4": { name: "Fernhill Festive Bites (example)", brandName: "Fernhill (example)", treat: true,
    ingredients: "Oats (40%), peanut butter (20%), raisins (5%), eggs, coconut oil", claims: ["All natural", "Home-style recipe"] }
};

const FDA = ["US FDA: diet and dilated cardiomyopathy", "https://www.fda.gov/animal-veterinary/news-events/fda-investigation-potential-link-between-certain-diets-and-canine-dilated-cardiomyopathy"];
const FEDIAF = ["FEDIAF Nutritional Guidelines", "https://europeanpetfood.org/wp-content/uploads/2024/09/FEDIAF-Nutritional-Guidelines_2024.pdf"];
const MSD = ["MSD Veterinary Manual: food hazards", "https://www.msdvetmanual.com/veterinary/special-pet-topics/poisoning/food-hazards"];
const UKPF = ["UK Pet Food: labelling", "https://www.ukpetfood.org/new-trade-zone/codes-of-practice/labelling.html"];

const PAGES = {
  derivatives: { title: "Derivatives and by-products", blurb: "What \u201cmeat and animal derivatives\u201d does and doesn\u2019t tell you.", says: "Derivatives are nasty filler.",
    body: ["It is a permitted category name for animal by-products. It can include organs such as liver and kidney, which are nutritious.",
      "The problem is that you cannot tell which animals or parts are in it, and the recipe behind the words can change.",
      "So we mark it down for transparency. We do not treat the words as proof of harm."], sources: [UKPF] },
  extracts: { title: "Extracts", blurb: "A tiny amount of something with a big name on the front.", says: "Contains real herbs, fruit and botanicals.",
    body: ["An extract is something taken out of a plant or animal. Yucca, chicory root and rosemary extracts are common.",
      "Check the percentage. An ingredient at a few thousandths of a percent may look good on a pack while doing very little.",
      "An extract is not the same as the whole food, and on its own it is neither good nor bad."], sources: [UKPF] },
  percentages: { title: "Percentages and \u201cwith chicken\u201d", blurb: "4% chicken can still put a chicken on the front.", says: "With tender chicken.",
    body: ["Ingredients are listed in descending order by weight.",
      "When a pack highlights an ingredient, it has to show how much is included. Look for the percentage: it can be very small.",
      "The rest of the meat in a \u201cwith chicken\u201d food may be from other animals."], sources: [UKPF] },
  cereals: { title: "Cereals and grains", blurb: "Grains aren\u2019t villains; unnamed ones are just unclear.", says: "Grains are cheap filler that dogs can\u2019t digest.",
    body: ["Dogs can digest properly cooked grains, and grains supply energy and fibre. Some dogs react to particular ones.",
      "\u201cCereals\u201d without names means you can\u2019t tell which grains you are feeding, which matters if your dog has a sensitivity."], sources: [FEDIAF] },
  "grain-free": { title: "Grain-free", blurb: "Popular, and not automatically healthier.", says: "Closer to what wolves eat.",
    body: ["Grain-free foods replace grain with other starches, often peas, lentils or potato.",
      "The US FDA has investigated reports of a heart condition, dilated cardiomyopathy, in dogs eating such diets. It has not established a cause.",
      "Ask your vet before choosing grain-free unless your dog has a reason to avoid grain."], sources: [FDA] },
  sugars: { title: "Sugars", blurb: "Added for taste, texture or colour.", says: "Tasty recipe your dog will love.",
    body: ["Sugar, syrup, caramel and \u201cvarious sugars\u201d add calories that dogs don\u2019t need.",
      "Xylitol is different and far more serious: it is toxic to dogs."], sources: [MSD] },
  additives: { title: "Additives", blurb: "Preservatives, antioxidants and colours.", says: "No artificial anything.",
    body: ["Preservatives and antioxidants stop food spoiling, which protects your dog. \u201cAdditive free\u201d is not automatically safer.",
      "Added colour does nothing for the dog.", "Where the evidence against an additive is weak or debated, we label it Limited."], sources: [UKPF] },
  water: { title: "Water and dry matter", blurb: "Why 9% protein can beat 25%.", says: "Compare the numbers on the back.",
    body: ["Wet food is mostly water, so its label percentages look low.",
      "Remove the water to compare: protein \u00f7 (100 \u2212 moisture) \u00d7 100. A wet food with 9% protein and 80% moisture is 45% protein in dry matter. A dry food with 25% protein and 8% moisture is about 27%.",
      "Vetted scores nutrition on dry matter."], sources: [FEDIAF] },
  complete: { title: "Complete or complementary", blurb: "One can be a whole diet, the other can\u2019t.", says: "A delicious meal.",
    body: ["A complete food is formulated to provide everything a dog needs at the stated amount.",
      "A complementary food, including many treats and toppers, must be fed alongside something else."], sources: [FEDIAF] },
  toxic: { title: "Foods toxic to dogs", blurb: "If your dog has eaten one of these, ring a vet now.", says: "Real fruit. Human grade.",
    body: ["Xylitol, grapes and raisins, chocolate and cocoa, onion and macadamia nuts can all harm dogs. Garlic can too, but only in large amounts, so a trace is marked down rather than treated as toxic.",
      "Any of these in an ingredient list puts a food in the red, however good the rest is.",
      "If your dog has eaten something on this list, contact a vet straight away without waiting for symptoms."], sources: [MSD] }
};
