import type { Course, Kind, Recipe } from "../lib/recipe";

/**
 * Beseder's starter cookbook. These are dishes everybody's kitchen has, and the words are our own: never paste a recipe from a book or a website
 * here. Nobody has cooked from these exact words yet, and each one's page says so. When someone does, fix what needs fixing.
 *
 * Tests go over all of them: what can't be eaten together, amounts that can be made bigger or smaller, and coming back the same when pasted.
 * Safe temperatures are the USDA's: 165°F for poultry, 160°F for ground meat, 145°F for fish.
 */
type Row = Omit<Recipe, "seenBy" | "stars" | "starred">;
const lines = (text: string) => text.trim().split("\n").map(l => l.trim());
const make = (id: string, title: string, course: Course, kind: Kind, serves: number, minutes: number, ingredients: string, steps: string, note = ""): Row =>
  ({ id: "sample-" + id, from: "sample", title, course, kind, serves, minutes, ingredients: lines(ingredients), steps: lines(steps), note });

export const STARTER: readonly Row[] = [
  // Challah
  make("classic-challah", "Classic Challah", "Challah", "pareve", 12, 210, `
    1 cup warm water
    1 tbsp dry yeast
    1/3 cup sugar
    4 1/2 cups bread flour
    2 eggs
    1/3 cup oil
    2 tsp salt
    1 egg, beaten, for the top
    2 tbsp sesame seeds`, `
    Stir the yeast and a spoonful of the sugar into the warm water. Wait 10 minutes, until it foams.
    Add the rest of the sugar, two eggs, the oil, the salt and most of the flour. Knead for 10 minutes, adding flour until the dough is soft and barely sticky.
    Put it in an oiled bowl, cover it, and let it rise until doubled, about an hour and a half.
    Divide it in two, braid each half, and lay them on a lined pan. Cover and let them puff up for 40 minutes.
    Heat the oven to 350°F. Brush the loaves with the beaten egg and scatter the seeds on top.
    Bake for 30 to 35 minutes, until deep gold and hollow-sounding when you tap the bottom.`, "Makes two loaves. A batch this size is too small to separate challah from. Ask your rav before making a bigger one."),
  make("honey-challah-rolls", "Honey Challah Rolls", "Challah", "pareve", 16, 170, `
    1 1/4 cups warm water
    1 tbsp dry yeast
    1/2 cup honey
    5 cups flour
    2 eggs
    1/3 cup oil
    1 tbsp kosher salt
    1 egg, beaten, for the top`, `
    Mix the water, yeast and honey, and wait 10 minutes until it bubbles.
    Work in two eggs, the oil, the salt and the flour, then knead for 8 to 10 minutes until smooth.
    Cover and leave somewhere warm until doubled, about an hour and 15 minutes.
    Cut the dough into 16 pieces. Roll each one into a rope and tie it in a loose knot.
    Let the knots rise on a lined pan for 30 minutes while the oven heats to 350°F.
    Brush with the beaten egg and bake for 18 to 20 minutes, until golden.`, "They freeze well. Warm them wrapped in foil."),
  make("pull-apart-garlic-challah", "Pull-Apart Garlic Challah", "Challah", "pareve", 10, 190, `
    1 cup warm water
    1 tbsp dry yeast
    2 tbsp sugar
    4 cups bread flour
    1 egg
    1/2 cup olive oil
    2 tsp salt
    5 garlic cloves, crushed
    1/4 cup parsley, chopped`, `
    Stir the yeast and sugar into the water and leave it for 10 minutes to foam.
    Add the flour, egg, salt and half of the oil. Knead for 10 minutes, then let it rise until doubled, about an hour and a half.
    Mix the garlic and parsley into the rest of the oil.
    Pinch off pieces the size of a walnut, roll them into balls, and dip each one in the garlic oil.
    Pile them loosely in a round pan and let them rise for 30 minutes.
    Bake at 350°F for 35 minutes, until the top is brown and the middle is cooked through.`),

  // Fish
  make("lemon-dill-salmon", "Lemon Dill Salmon", "Fish", "pareve", 6, 25, `
    2 lb salmon fillet
    2 tbsp olive oil
    2 lemons
    3 garlic cloves, minced
    1/4 cup dill, chopped
    1 tsp kosher salt
    1/4 tsp black pepper`, `
    Heat the oven to 400°F. Slice one lemon thinly and lay the slices on a lined pan.
    Set the salmon on the lemon, skin down.
    Mix the oil, garlic, dill, salt, pepper and the juice of the other lemon, and spread it over the fish.
    Bake for 15 to 18 minutes, until it flakes easily and is 145°F in the thickest part.`, "Good hot, and just as good cold for Shabbos lunch."),
  make("moroccan-fish", "Moroccan Fish in Red Sauce", "Fish", "pareve", 6, 50, `
    6 thick white fish fillets
    1/4 cup olive oil
    8 garlic cloves, sliced
    2 red peppers, sliced
    1 can (15 oz) chickpeas, drained
    3 tbsp tomato paste
    1 tbsp sweet paprika
    1 tsp cumin
    1/2 tsp hot paprika
    1 1/2 tsp kosher salt
    1 1/2 cups water
    1 bunch cilantro`, `
    Warm the oil in a wide pan over medium heat. Cook the garlic and peppers for 8 minutes, until soft.
    Stir in the tomato paste, both paprikas, the cumin and the salt, and let them sizzle for a minute.
    Add the water and chickpeas. Simmer for 15 minutes, until the sauce thickens.
    Lay the fish in the sauce, spoon some over the top, and tuck in most of the cilantro.
    Cover and cook on low for 12 to 15 minutes, until the fish flakes. Finish with the rest of the cilantro.`, "Serve it with challah for the sauce. Leave out the hot paprika for children."),
  make("baked-gefilte-fish", "Baked Gefilte Fish Loaf", "Fish", "pareve", 8, 100, `
    1 frozen gefilte fish loaf
    2 carrots, sliced
    1 onion, sliced
    2 tbsp olive oil
    1 tbsp sugar
    1/2 tsp black pepper
    1/2 cup water`, `
    Heat the oven to 350°F. Scatter the onion and carrots in a loaf pan and pour in the water.
    Take the wrapper and paper off the frozen loaf and set it on the vegetables.
    Rub the top with the oil and sprinkle on the sugar and pepper.
    Cover tightly and bake for an hour and 15 minutes, then uncover for the last 15 minutes to brown.
    Cool it in the pan, then chill. Slice it cold.`, "Check the wrapper too: brands differ in size and time."),
  make("teriyaki-salmon", "Sticky Teriyaki Salmon", "Fish", "pareve", 4, 30, `
    4 salmon fillets
    1/4 cup soy sauce
    3 tbsp honey
    1 tbsp rice vinegar
    2 garlic cloves, grated
    1 tsp ginger, grated
    2 tsp cornstarch
    1 tbsp sesame seeds`, `
    Whisk the soy sauce, honey, vinegar, garlic, ginger and cornstarch in a small pot.
    Stir it over medium heat for 3 minutes, until it is thick and shiny.
    Set the salmon on a lined pan and brush on half of the sauce.
    Bake at 400°F for 12 to 14 minutes, until the fish is 145°F inside.
    Brush on the rest of the sauce and scatter the sesame seeds over it.`),
  make("crispy-baked-fish", "Crispy Baked Fish Sticks", "Fish", "pareve", 5, 35, `
    1 1/2 lb tilapia or flounder
    1/2 cup flour
    2 eggs, beaten
    2 cups panko crumbs
    1 tsp garlic powder
    1 tsp paprika
    1 tsp kosher salt
    3 tbsp oil`, `
    Heat the oven to 425°F with a large pan inside, so the pan gets hot.
    Cut the fish into strips and pat them dry.
    Put the flour in one bowl and the eggs in another. Mix the crumbs, garlic powder, paprika, salt and oil in a third.
    Dip each strip in flour, then egg, then crumbs, pressing so they stick.
    Lay them on the hot pan and bake for 14 to 16 minutes, turning once, until crisp and 145°F inside.`),

  // Soup
  make("matzah-balls", "Matzah Balls", "Soup", "pareve", 8, 90, `
    4 eggs
    1/4 cup oil
    1/4 cup seltzer
    1 cup matzah meal
    1 tsp kosher salt
    1/4 tsp black pepper
    2 tbsp dill, chopped`, `
    Beat the eggs with the oil and seltzer. Stir in the matzah meal, salt, pepper and dill.
    Cover and chill for at least 30 minutes, until it is firm enough to roll.
    Bring a wide pot of salted water to a boil.
    With wet hands, roll the mixture into balls a bit bigger than a walnut. Don't press hard.
    Drop them in, lower the heat, cover, and simmer for 35 to 40 minutes without lifting the lid.
    Move them to hot soup and let them soak for a few minutes before serving.`, "Cook them in water and not in the soup, so the soup stays clear."),
  make("butternut-squash-soup", "Roasted Butternut Squash Soup", "Soup", "pareve", 8, 75, `
    1 large butternut squash
    2 onions, cut in wedges
    2 apples, cored and quartered
    4 garlic cloves
    3 tbsp olive oil
    6 cups vegetable broth
    1/2 tsp cinnamon
    2 tsp kosher salt`, `
    Heat the oven to 425°F. Halve the squash and scoop out the seeds.
    Put the squash, onions, apples and garlic on a pan and toss them with the oil and half of the salt.
    Roast for 45 minutes, until very soft and brown at the edges.
    Scoop the squash out of its skin into a pot. Add everything else from the pan, the broth, the cinnamon and the rest of the salt.
    Simmer for 10 minutes, then blend until smooth. Thin it with water if you like.`),
  make("mushroom-barley-soup", "Mushroom Barley Soup", "Soup", "pareve", 8, 90, `
    3 tbsp oil
    2 onions, diced
    3 carrots, diced
    3 celery stalks, diced
    1 lb mushrooms, sliced
    3 garlic cloves, minced
    3/4 cup pearl barley
    8 cups vegetable broth
    2 bay leaves
    1 tbsp soy sauce`, `
    Heat the oil in a big pot and cook the onions slowly for 10 minutes, until golden.
    Add the carrots, celery and mushrooms. Cook until the mushrooms give up their water and start to brown.
    Stir in the garlic and barley for a minute.
    Pour in the broth, add the bay leaves and bring to a boil.
    Cover and simmer for an hour, until the barley is tender. Take out the bay leaves and stir in the soy sauce.`, "It thickens overnight. Add water when you warm it."),
  make("split-pea-soup", "Split Pea Soup", "Soup", "pareve", 8, 105, `
    2 tbsp oil
    2 onions, diced
    4 carrots, sliced
    3 celery stalks, sliced
    1 lb green split peas, rinsed
    1 zucchini, diced
    10 cups water
    1 tbsp kosher salt
    1/2 tsp black pepper`, `
    Cook the onions in the oil for 8 minutes, until soft.
    Add the carrots, celery, zucchini, peas and water. Bring to a boil and skim the foam.
    Lower the heat and simmer, partly covered, for an hour and 20 minutes. Stir now and then so the peas don't stick.
    Add the salt and pepper. Blend it a little if you like it smooth.`),
  make("red-lentil-soup", "Red Lentil Soup", "Soup", "pareve", 6, 45, `
    3 tbsp olive oil
    1 large onion, diced
    3 carrots, diced
    4 garlic cloves, minced
    2 tsp cumin
    1 tsp turmeric
    1 1/2 cups red lentils, rinsed
    7 cups water
    2 tsp kosher salt
    1 lemon`, `
    Cook the onion and carrots in the oil for 10 minutes.
    Add the garlic, cumin and turmeric and stir for a minute.
    Add the lentils and water. Simmer for 25 minutes, until the lentils fall apart.
    Stir in the salt and the juice of the lemon. Blend half of it for a thicker soup.`),
  make("meat-and-bean-soup", "Hearty Beef and Bean Soup", "Soup", "meat", 8, 180, `
    2 tbsp oil
    2 lb beef stew meat
    2 onions, diced
    4 carrots, sliced
    3 celery stalks, sliced
    2 cans (15 oz) white beans, drained
    1/2 cup pearl barley
    1 can (28 oz) crushed tomatoes
    8 cups water
    1 tbsp kosher salt`, `
    Brown the meat in the oil in two batches, then set it aside.
    Cook the onions, carrots and celery in the same pot for 8 minutes.
    Put the meat back with the tomatoes, water and salt. Cover and simmer for an hour and a half.
    Add the barley and beans and simmer for another hour, until the meat is soft enough to cut with a spoon.`),
  make("creamy-broccoli-soup", "Creamy Broccoli Cheddar Soup", "Soup", "dairy", 6, 45, `
    3 tbsp butter
    1 onion, diced
    1/4 cup flour
    3 cups milk
    2 cups vegetable broth
    1 lb broccoli, cleaned and checked, chopped
    1 carrot, grated
    2 cups cheddar, grated
    1 tsp kosher salt`, `
    Melt the butter and cook the onion for 5 minutes. Stir in the flour for a minute.
    Whisk in the milk and broth a little at a time, until smooth.
    Add the broccoli, carrot and salt. Simmer gently for 20 minutes, until tender.
    Take it off the heat and stir in the cheese by the handful until it melts.`, "Don't let it boil once the cheese is in, or it can turn grainy."),

  // Dips and appetizers
  make("hummus", "Smooth Hummus", "Dips", "pareve", 8, 15, `
    2 cans (15 oz) chickpeas, drained
    1/2 cup tahini
    1/4 cup lemon juice
    2 garlic cloves
    1 tsp kosher salt
    1/2 tsp cumin
    1/3 cup ice water
    2 tbsp olive oil`, `
    Blend the tahini, lemon juice, garlic, salt and cumin until thick and pale.
    Add the chickpeas and blend for 2 minutes, scraping the sides.
    With the machine running, pour in the ice water until it is light and very smooth.
    Spread it in a bowl, make a well with a spoon, and pour in the oil.`, "Warm the chickpeas in the microwave first and it comes out even smoother."),
  make("matbucha", "Matbucha", "Dips", "pareve", 10, 80, `
    1/3 cup olive oil
    8 garlic cloves, sliced
    3 red peppers, diced
    1 jalapeño, minced
    2 cans (28 oz) diced tomatoes
    1 tbsp sweet paprika
    1 tbsp sugar
    2 tsp kosher salt`, `
    Warm the oil in a wide pot and cook the garlic, peppers and jalapeño for 10 minutes, until soft.
    Add the tomatoes with their juice, the paprika, sugar and salt.
    Simmer uncovered on low for an hour, stirring often, until it is thick and jammy.
    Cool it before serving.`, "Keeps for a week in the fridge."),
  make("babaganoush", "Smoky Babaganoush", "Dips", "pareve", 8, 60, `
    2 large eggplants
    1/4 cup tahini
    3 tbsp lemon juice
    2 garlic cloves, crushed
    1 tsp kosher salt
    2 tbsp olive oil
    2 tbsp parsley, chopped`, `
    Prick the eggplants all over with a fork.
    Broil them close to the heat for 35 to 40 minutes, turning a few times, until the skin is black and the inside collapses.
    Let them cool, then peel them and drain the flesh in a strainer for 10 minutes.
    Mash it with the tahini, lemon juice, garlic and salt.
    Top with the oil and parsley.`),
  make("dill-dip", "Creamy Dill Dip", "Dips", "pareve", 8, 10, `
    1 cup mayonnaise
    1/2 cup dill, chopped
    2 garlic cloves
    1 tbsp lemon juice
    1/2 tsp kosher salt`, `
    Blend everything until it is smooth and pale green.
    Chill for an hour so the garlic mellows.`, "The one for challah on Friday night."),
  make("olive-dip", "Olive Dip", "Dips", "pareve", 8, 10, `
    1 can (6 oz) pitted green olives, drained
    1/2 cup mayonnaise
    2 garlic cloves
    1 tbsp olive oil`, `
    Pulse the olives and garlic until finely chopped, but not a paste.
    Stir in the mayonnaise and oil. Taste before adding salt, because olives have plenty.`),
  make("guacamole", "Chunky Guacamole", "Dips", "pareve", 6, 15, `
    4 ripe avocados
    1/2 red onion, finely diced
    1 tomato, seeded and diced
    1 jalapeño, minced
    2 limes
    1 tsp kosher salt
    1/4 cup cilantro, chopped`, `
    Mash the avocados with the juice of the limes and the salt, leaving some lumps.
    Fold in the onion, tomato, jalapeño and cilantro.
    Press plastic wrap right on top until serving, so it stays green.`),
  make("franks-in-blanks", "Franks in Blanks", "Dips", "meat", 10, 40, `
    1 package puff pastry, thawed
    1 package (14 oz) cocktail franks
    1 egg, beaten
    2 tbsp sesame seeds
    1/4 cup yellow mustard`, `
    Heat the oven to 400°F. Roll the pastry out a little and cut it into strips the width of the franks.
    Wrap each frank in a strip and set it on a lined pan, seam down.
    Brush with the egg and sprinkle on the sesame seeds.
    Bake for 20 to 25 minutes, until puffed and brown. Serve with the mustard.`, "Look for pareve puff pastry: some is made with butter."),
  make("potato-knishes", "Mini Potato Knishes", "Dips", "pareve", 12, 90, `
    2 lb potatoes, peeled
    3 onions, diced
    1/4 cup oil
    2 tsp kosher salt
    1/2 tsp black pepper
    1 package puff pastry, thawed
    1 egg, beaten`, `
    Boil the potatoes until soft, about 20 minutes. Drain them well and mash.
    Fry the onions in the oil for 20 minutes, until deep brown. Stir them into the potatoes with the salt and pepper, and let it cool.
    Roll out the pastry and cut it into long strips. Pile the potato down the middle of each and roll it closed.
    Slice into pieces, set them on a lined pan and brush with the egg.
    Bake at 400°F for 25 minutes, until golden.`),

  // Salads
  make("israeli-salad", "Israeli Salad", "Salads", "pareve", 6, 15, `
    4 tomatoes
    5 small cucumbers
    1/2 red onion
    1/4 cup parsley, chopped
    3 tbsp olive oil
    1 lemon
    1 tsp kosher salt`, `
    Dice the tomatoes, cucumbers and onion as small and as even as you have patience for.
    Toss them with the parsley, oil, salt and the juice of the lemon.
    Serve it soon, before it turns watery.`),
  make("cucumber-dill-salad", "Pickled Cucumber Salad", "Salads", "pareve", 8, 20, `
    6 small cucumbers, thinly sliced
    1/2 red onion, thinly sliced
    1/2 cup white vinegar
    1/4 cup water
    1/4 cup sugar
    1 tsp kosher salt
    2 tbsp dill, chopped`, `
    Shake the vinegar, water, sugar and salt in a jar until the sugar is gone.
    Pour it over the cucumbers, onion and dill.
    Chill for at least 2 hours, stirring once.`, "Better on the second day."),
  make("crunchy-cabbage-salad", "Crunchy Purple Cabbage Salad", "Salads", "pareve", 10, 15, `
    1 bag (16 oz) shredded purple cabbage
    4 scallions, sliced
    1/2 cup slivered almonds, toasted
    1/2 cup dried cranberries
    1/3 cup oil
    1/4 cup white vinegar
    1/4 cup sugar
    1 tbsp soy sauce
    1 cup chow mein noodles`, `
    Shake the oil, vinegar, sugar and soy sauce in a jar.
    Toss the cabbage, scallions and cranberries with the dressing.
    Add the almonds and noodles right before serving, so they stay crunchy.`),
  make("coleslaw", "Classic Coleslaw", "Salads", "pareve", 10, 15, `
    1 bag (16 oz) shredded green cabbage
    2 carrots, grated
    3/4 cup mayonnaise
    2 tbsp sugar
    2 tbsp white vinegar
    1 tsp kosher salt`, `
    Whisk the mayonnaise, sugar, vinegar and salt.
    Toss with the cabbage and carrots.
    Chill for an hour, then stir again and taste for salt.`),
  make("moroccan-carrot-salad", "Moroccan Carrot Salad", "Salads", "pareve", 8, 30, `
    2 lb carrots, sliced
    1/4 cup olive oil
    3 garlic cloves, crushed
    2 tsp sweet paprika
    1 tsp cumin
    3 tbsp lemon juice
    1 tsp kosher salt
    1/4 cup cilantro, chopped`, `
    Boil the carrots in salted water for 8 to 10 minutes, until tender but not mushy. Drain them.
    Warm the oil with the garlic, paprika and cumin for a minute, just until it smells good.
    Toss with the carrots, lemon juice and salt. Add the cilantro once it cools.`),
  make("beet-feta-salad", "Roasted Beet and Feta Salad", "Salads", "dairy", 6, 70, `
    5 beets, scrubbed
    6 oz arugula, cleaned and checked
    4 oz feta, crumbled
    1/2 cup walnuts, toasted
    3 tbsp olive oil
    2 tbsp balsamic vinegar
    1 tbsp honey
    1/2 tsp kosher salt`, `
    Wrap the beets in foil and roast at 400°F for 50 to 60 minutes, until a knife slides in.
    Cool them, rub off the skins, and cut them into wedges.
    Whisk the oil, vinegar, honey and salt.
    Dress the arugula, then top with the beets, feta and walnuts.`),
  make("quinoa-tabbouleh", "Quinoa Tabbouleh", "Salads", "pareve", 8, 35, `
    1 cup quinoa, rinsed
    2 cups water
    3 tomatoes, diced
    3 small cucumbers, diced
    2 cups parsley, cleaned and checked, chopped
    1/2 cup mint, chopped
    1/3 cup olive oil
    1/3 cup lemon juice
    1 1/2 tsp kosher salt`, `
    Cook the quinoa in the water, covered, for 15 minutes. Fluff it and spread it on a tray to cool.
    Mix it with the tomatoes, cucumbers, parsley and mint.
    Dress with the oil, lemon juice and salt.`),
  make("pasta-salad", "Pesto Pasta Salad", "Salads", "pareve", 8, 25, `
    1 lb rotini
    2 cups basil, cleaned and checked
    1/3 cup pine nuts
    2 garlic cloves
    1/2 cup olive oil
    1 pint cherry tomatoes, halved
    1/2 cup black olives, sliced
    1 1/2 tsp kosher salt`, `
    Boil the pasta in salted water, drain it and rinse it cold.
    Blend the basil, pine nuts, garlic, oil and salt into a pesto.
    Toss everything together and taste for salt.`),

  // Chicken and turkey
  make("roast-chicken-potatoes", "Friday Night Roast Chicken and Potatoes", "Main", "meat", 6, 100, `
    1 whole chicken, cut in 8
    2 lb potatoes, cut in chunks
    2 onions, cut in wedges
    1/4 cup olive oil
    1 tbsp sweet paprika
    2 tsp garlic powder
    2 tsp kosher salt
    1/2 tsp black pepper`, `
    Heat the oven to 400°F.
    Toss the potatoes and onions in a roasting pan with half of the oil and half of the spices.
    Rub the chicken with the rest and set it on top, skin up.
    Roast for an hour and 15 minutes, basting once, until the skin is brown and the thickest part is 165°F.
    Rest it for 10 minutes before serving.`),
  make("chicken-schnitzel", "Crispy Chicken Schnitzel", "Main", "meat", 6, 40, `
    2 lb thin chicken cutlets
    1/2 cup flour
    3 eggs, beaten
    1 tbsp Dijon mustard
    2 cups breadcrumbs
    1 tsp paprika
    1 1/2 tsp kosher salt
    1 cup oil, for frying`, `
    Season the cutlets with the salt. Beat the mustard into the eggs, and the paprika into the crumbs.
    Dip each cutlet in flour, then egg, then crumbs. Press the crumbs on.
    Heat the oil in a wide pan until a crumb sizzles right away.
    Fry in batches for 3 to 4 minutes a side, until deep gold and 165°F inside.
    Drain on a rack, not on paper, so the bottom stays crisp.`, "Never leave hot oil alone, and never put out an oil fire with water: cover it."),
  make("sheet-pan-shawarma", "Sheet Pan Chicken Shawarma", "Main", "meat", 6, 50, `
    2 1/2 lb boneless chicken thighs, sliced
    2 onions, sliced
    1/4 cup olive oil
    1/4 cup lemon juice
    4 garlic cloves, crushed
    1 tbsp cumin
    1 tbsp paprika
    1 tsp turmeric
    1/2 tsp cinnamon
    2 tsp kosher salt`, `
    Mix everything in a bowl. If you have an hour, let it sit in the fridge.
    Spread it on a large pan in one layer.
    Roast at 425°F for 30 to 35 minutes, stirring once, until the edges char and the chicken is 165°F.
    Pile into laffa with salad, pickles and tahini.`),
  make("chicken-and-rice", "One Pan Chicken and Rice", "Main", "meat", 6, 85, `
    8 chicken drumsticks
    2 cups long grain rice, rinsed
    1 onion, diced
    3 carrots, grated
    3 1/2 cups boiling water
    3 tbsp oil
    1 tbsp paprika
    1 tsp turmeric
    1 tbsp kosher salt`, `
    Heat the oven to 375°F. Mix the rice, onion, carrots, turmeric and half of the salt in a deep pan.
    Rub the chicken with the oil, paprika and the rest of the salt, and lay it on the rice.
    Pour the boiling water around the chicken, not over it.
    Cover very tightly with foil and bake for 50 minutes.
    Uncover and bake for 20 more minutes, until the skin is brown and the chicken is 165°F.`),
  make("sesame-chicken", "Better Than Takeout Sesame Chicken", "Main", "meat", 5, 40, `
    2 lb boneless chicken breast, cubed
    1/2 cup cornstarch
    1/3 cup oil
    1/3 cup soy sauce
    1/3 cup honey
    3 tbsp ketchup
    2 tbsp rice vinegar
    3 garlic cloves, minced
    2 tbsp sesame seeds`, `
    Toss the chicken in the cornstarch until coated.
    Fry it in the oil in two batches, about 6 minutes each, until crisp and 165°F inside. Take it out and pour off the oil.
    Simmer the soy sauce, honey, ketchup, vinegar and garlic in the same pan for 3 minutes, until sticky.
    Toss the chicken in the sauce and finish with the sesame seeds. Serve over rice.`),
  make("apricot-chicken", "Sticky Apricot Chicken", "Main", "meat", 8, 80, `
    8 chicken legs, bone in
    3/4 cup apricot jam
    1/4 cup soy sauce
    2 tbsp Dijon mustard
    3 garlic cloves, minced
    1 onion, sliced
    1/2 tsp black pepper`, `
    Heat the oven to 375°F. Spread the onion in a baking pan and set the chicken on it.
    Stir the jam, soy sauce, mustard, garlic and pepper, and pour it over.
    Cover and bake for 40 minutes.
    Uncover, baste, and bake for 30 minutes more, until dark and sticky and 165°F inside.`),
  make("bbq-pulled-chicken", "Slow Cooker Pulled Chicken", "Main", "meat", 8, 260, `
    3 lb boneless chicken thighs
    1 1/2 cups barbecue sauce
    1 onion, sliced
    2 tbsp apple cider vinegar
    1 tbsp brown sugar
    1 tsp garlic powder`, `
    Lay the onion in the slow cooker with the chicken on top.
    Stir the sauce, vinegar, sugar and garlic powder, and pour it over.
    Cook on high for 4 hours, or on low for 6 to 7, until it is 165°F and falls apart.
    Shred it with two forks and stir it back into the sauce. Serve on buns with coleslaw.`),
  make("roast-turkey-breast", "Herb Roasted Turkey Breast", "Main", "meat", 8, 120, `
    4 lb turkey breast, bone in
    3 tbsp olive oil
    4 garlic cloves, minced
    1 tbsp thyme
    1 tbsp rosemary, chopped
    2 tsp kosher salt
    1 onion, sliced
    1 cup white wine`, `
    Heat the oven to 350°F. Put the onion in a roasting pan and pour in the wine.
    Mix the oil, garlic, herbs and salt, and rub it over the turkey and under the skin.
    Roast skin up for an hour and a half to an hour and 45 minutes, until it is 165°F in the thickest part.
    Rest it, covered loosely, for 15 minutes. Slice against the grain and serve with the pan juices.`),
  make("orange-glazed-duck", "Orange Glazed Duck Legs", "Main", "meat", 4, 130, `
    4 duck legs
    1 1/2 tsp kosher salt
    1 cup orange juice
    1/4 cup honey
    2 tbsp soy sauce
    1 tbsp balsamic vinegar
    1 orange, sliced`, `
    Prick the duck skin all over with a fork and rub it with the salt.
    Roast skin up on a rack at 325°F for an hour and a half, pouring off the fat halfway.
    Meanwhile, boil the juice, honey, soy sauce and vinegar until syrupy, about 15 minutes.
    Brush the duck with the glaze, add the orange slices, and roast at 400°F for 15 minutes, until dark and shiny and at least 165°F.`, "Keep the fat for roasting potatoes. It is fleishig, of course."),

  // Beef and lamb
  make("sweet-brisket", "Sweet and Tangy Brisket", "Main", "meat", 10, 270, `
    5 lb brisket
    3 onions, sliced
    1 cup ketchup
    1 cup dry red wine
    1/3 cup brown sugar
    2 tbsp apple cider vinegar
    5 garlic cloves, crushed
    1 tbsp kosher salt
    1 tsp black pepper`, `
    Heat the oven to 325°F. Rub the brisket with the salt and pepper.
    Spread the onions in a roasting pan and put the brisket on top, fat side up.
    Whisk the ketchup, wine, sugar, vinegar and garlic, and pour it over.
    Cover tightly with two layers of foil and cook for 4 hours, until a fork twists in easily.
    Cool it completely, slice it against the grain, and warm it in its sauce.`, "Make it a day or two ahead. It slices better cold and tastes better later."),
  make("beef-stew", "Beef Stew", "Main", "meat", 6, 180, `
    2 1/2 lb beef stew meat
    3 tbsp flour
    3 tbsp oil
    2 onions, chopped
    4 garlic cloves, minced
    3 tbsp tomato paste
    1 cup dry red wine
    4 cups beef broth
    5 carrots, cut in chunks
    1 1/2 lb potatoes, cut in chunks
    2 tsp kosher salt`, `
    Toss the beef with the flour and salt. Brown it in the oil in batches, then set it aside.
    Cook the onions in the same pot for 6 minutes. Add the garlic and tomato paste for a minute.
    Pour in the wine and scrape up the brown bits. Put the beef back with the broth.
    Cover and simmer on low for an hour and a half.
    Add the carrots and potatoes and cook for 45 minutes more, until everything is tender.`),
  make("sweet-sour-meatballs", "Sweet and Sour Meatballs", "Main", "meat", 8, 75, `
    2 lb ground beef
    2 eggs
    1/2 cup breadcrumbs
    1 onion, grated
    1 tsp garlic powder
    1 1/2 tsp kosher salt
    1 can (28 oz) crushed tomatoes
    1/2 cup brown sugar
    1/4 cup lemon juice`, `
    Bring the tomatoes, sugar and lemon juice to a simmer in a wide pot.
    Mix the beef, eggs, crumbs, onion, garlic powder and salt with a light hand.
    Roll into balls the size of a golf ball and lower them into the sauce.
    Cover and simmer on low for 50 minutes, shaking the pot now and then. They should be 160°F inside.`, "They freeze well in their sauce."),
  make("unstuffed-cabbage", "Unstuffed Cabbage", "Main", "meat", 8, 100, `
    2 lb ground beef
    1 onion, diced
    1 bag (16 oz) shredded green cabbage
    1 cup rice
    1 can (28 oz) crushed tomatoes
    2 cups water
    1/3 cup brown sugar
    1/4 cup lemon juice
    1/3 cup raisins
    2 tsp kosher salt`, `
    Brown the beef and onion in a big pot, breaking up the meat.
    Add the cabbage and stir until it wilts, about 8 minutes.
    Stir in the tomatoes, water, sugar, lemon juice, raisins, salt and rice.
    Cover and simmer on low for an hour, stirring a few times, until the rice is soft.`, "All of the taste of stuffed cabbage and none of the rolling."),
  make("pepper-steak", "Pepper Steak", "Main", "meat", 5, 45, `
    2 lb pepper steak, sliced thin
    3 tbsp oil
    2 onions, sliced
    3 peppers, sliced
    4 garlic cloves, minced
    1/3 cup soy sauce
    2 tbsp brown sugar
    1 cup water
    2 tbsp cornstarch`, `
    Brown the meat in the oil over high heat in batches, a couple of minutes each. Take it out.
    Cook the onions and peppers in the same pan for 6 minutes. Add the garlic for a minute.
    Whisk the soy sauce, sugar, water and cornstarch until smooth.
    Return the meat, pour in the sauce, and simmer for 15 to 20 minutes, until thick and tender. Serve over rice.`),
  make("glazed-corned-beef", "Glazed Corned Beef", "Main", "meat", 10, 240, `
    4 lb pickled corned beef
    1/2 cup apricot jam
    1/4 cup brown sugar
    3 tbsp Dijon mustard
    1 tbsp soy sauce`, `
    Rinse the meat, cover it with cold water in a big pot, and bring it to a boil. Pour the water out and start again with fresh water.
    Simmer, covered, for 3 hours, until a fork goes in easily.
    Heat the oven to 375°F. Stir the jam, sugar, mustard and soy sauce.
    Set the meat in a pan, spread the glaze over it, and bake for 25 minutes, until it bubbles.
    Rest it, then slice against the grain.`, "Changing the water takes out some of the salt."),
  make("shepherds-pie", "Shepherd's Pie", "Main", "meat", 8, 80, `
    3 lb potatoes, peeled
    1/2 cup unsweetened soy milk
    1/4 cup olive oil
    2 lb ground beef
    1 onion, diced
    2 cups frozen peas and carrots
    3 tbsp tomato paste
    1 cup beef broth
    2 tsp kosher salt`, `
    Boil the potatoes until soft. Mash them with the soy milk, oil and half of the salt.
    Brown the beef and onion. Stir in the tomato paste, broth, vegetables and the rest of the salt, and simmer for 10 minutes.
    Spread the meat in a 9 by 13 inch pan and cover it with the potatoes. Rough up the top with a fork.
    Bake at 400°F for 30 minutes, until the peaks are brown and the middle is 165°F.`, "Use pareve soy milk, not regular milk."),
  make("lamb-stew-apricots", "Lamb Stew with Apricots", "Main", "meat", 6, 160, `
    2 1/2 lb lamb stew meat
    3 tbsp olive oil
    2 onions, sliced
    4 garlic cloves, minced
    2 tsp cumin
    1 tsp cinnamon
    1 cup dried apricots
    3 cups water
    2 tsp kosher salt
    1/2 cup slivered almonds, toasted`, `
    Brown the lamb in the oil in batches and set it aside.
    Cook the onions for 10 minutes, until golden. Add the garlic, cumin and cinnamon for a minute.
    Return the lamb with the water and salt. Cover and simmer for an hour and a half.
    Add the apricots and cook uncovered for 30 minutes, until the sauce is thick. Top with the almonds and serve over couscous.`),
  make("grilled-burgers", "Backyard Burgers", "Main", "meat", 6, 25, `
    2 lb ground beef
    1 tbsp kosher salt
    1 tsp black pepper
    6 hamburger buns
    1 onion, sliced
    2 tomatoes, sliced
    6 lettuce leaves, cleaned and checked`, `
    Divide the meat into 6 and shape it into patties wider than the buns. Press a dent in the middle of each so they stay flat.
    Salt and pepper both sides right before cooking.
    Grill over high heat for 4 to 5 minutes a side, until 160°F inside.
    Toast the buns and pile everything on.`),

  // Cholent
  make("classic-cholent", "Classic Shabbos Cholent", "Cholent", "meat", 10, 960, `
    1 cup mixed cholent beans
    2 lb flanken or stew meat
    2 onions, diced
    3 tbsp oil
    5 potatoes, cut in chunks
    3/4 cup pearl barley
    1/3 cup ketchup
    2 tbsp honey
    1 tbsp paprika
    1 tbsp kosher salt
    1 tsp garlic powder
    6 cups water`, `
    Soak the beans overnight. Drain them, cover with fresh water, and boil hard for 30 minutes. Drain again.
    Cook the onions in the oil until golden, about 10 minutes.
    Layer the onions, potatoes, meat, beans and barley in the slow cooker.
    Stir the ketchup, honey, paprika, salt and garlic powder into the water and pour it in. It should just cover everything.
    Cook on high until it bubbles, about 3 hours before Shabbos, then leave it on low until lunch.`, "Don't skip boiling the beans: a slow cooker doesn't get hot enough to make kidney beans safe. Ask your rav how to set up a slow cooker for Shabbos."),
  make("vegetarian-cholent", "Pareve Cholent", "Cholent", "pareve", 8, 900, `
    1 cup mixed cholent beans
    2 onions, diced
    1/4 cup oil
    4 potatoes, cut in chunks
    2 sweet potatoes, cut in chunks
    3/4 cup pearl barley
    2 tbsp soy sauce
    2 tbsp honey
    1 tbsp paprika
    1 tbsp kosher salt
    6 cups water`, `
    Soak the beans overnight. Drain them, cover with fresh water, boil hard for 30 minutes, and drain.
    Fry the onions in the oil for 15 minutes, until dark gold. That is where the taste comes from.
    Put everything in the slow cooker, with the water last.
    Cook on high for 3 hours, then on low overnight.`, "Boiling the beans first is what makes them safe."),
  make("sephardi-chamin", "Chamin with Chicken and Rice", "Cholent", "meat", 8, 840, `
    8 chicken legs, bone in
    2 cups long grain rice, rinsed
    2 onions, sliced
    4 potatoes, halved
    2 cans (15 oz) chickpeas, drained
    1/3 cup olive oil
    1 tbsp sweet paprika
    2 tsp cumin
    1 tsp turmeric
    1 tbsp kosher salt
    7 cups water`, `
    Cook the onions in the oil until brown. Stir in the spices and salt.
    Add the chicken and turn it in the onions for 5 minutes.
    Add the potatoes, chickpeas, rice and water, and bring it all to a boil.
    Cover tightly and move it to a 225°F oven until lunch the next day.`, "Ask your rav about leaving food in the oven over Shabbos."),

  // Dairy dinners
  make("baked-ziti", "Baked Ziti", "Main", "dairy", 8, 60, `
    1 lb ziti
    1 jar (24 oz) marinara sauce
    15 oz ricotta
    1 egg
    3 cups mozzarella, grated
    1/2 cup parmesan, grated
    1 tsp garlic powder
    1 tsp oregano`, `
    Heat the oven to 375°F. Boil the ziti for 2 minutes less than the package says, and drain it.
    Stir the ricotta, egg, garlic powder, oregano and half of the parmesan.
    Mix in the pasta, the sauce and a third of the mozzarella, and spread it in a 9 by 13 inch pan.
    Top with the rest of the cheese. Cover and bake for 25 minutes, then uncover for 10 minutes to brown.`),
  make("homemade-pizza", "Homemade Pizza", "Main", "dairy", 8, 110, `
    1 1/2 cups warm water
    2 tsp dry yeast
    1 tsp sugar
    4 cups bread flour
    2 tbsp olive oil
    2 tsp salt
    1 1/2 cups pizza sauce
    4 cups mozzarella, grated`, `
    Stir the yeast and sugar into the water and wait 5 minutes.
    Add the flour, oil and salt, and knead for 8 minutes. Cover and let it rise for an hour.
    Heat the oven to 450°F with a pan or stone inside.
    Divide the dough in two and stretch each piece on parchment.
    Spread on the sauce and cheese, slide it onto the hot pan, and bake for 13 to 16 minutes, until the bottom is crisp.`),
  make("mac-and-cheese", "Baked Mac and Cheese", "Main", "dairy", 8, 55, `
    1 lb elbow macaroni
    1/4 cup butter
    1/4 cup flour
    4 cups milk
    4 cups cheddar, grated
    1 tsp kosher salt
    1/2 tsp mustard powder
    1 cup panko crumbs`, `
    Heat the oven to 375°F. Boil the pasta until just tender and drain it.
    Melt the butter, stir in the flour, and cook for a minute. Whisk in the milk slowly and simmer until thick.
    Off the heat, stir in the salt, mustard powder and most of the cheese.
    Fold in the pasta, pour it into a pan, and top with the crumbs and the rest of the cheese.
    Bake for 20 minutes, until it bubbles.`),
  make("eggplant-parmesan", "Eggplant Parmesan", "Main", "dairy", 8, 90, `
    2 large eggplants, sliced
    1 tbsp kosher salt
    3 eggs, beaten
    2 cups breadcrumbs
    1/4 cup olive oil
    3 cups marinara sauce
    3 cups mozzarella, grated
    1/2 cup parmesan, grated`, `
    Salt the eggplant slices, leave them for 20 minutes, and pat them dry.
    Dip them in the egg and then the crumbs. Lay them on oiled pans and drizzle with the oil.
    Bake at 425°F for 25 minutes, turning once, until brown.
    Layer sauce, eggplant and cheeses in a baking dish, ending with cheese.
    Bake at 375°F for 25 minutes. Let it stand for 10 minutes before cutting.`),
  make("spinach-mushroom-quiche", "Spinach and Mushroom Quiche", "Main", "dairy", 8, 65, `
    1 frozen deep dish pie crust
    2 tbsp butter
    1 onion, diced
    8 oz mushrooms, sliced
    10 oz frozen chopped spinach, thawed and squeezed
    4 eggs
    1 1/4 cups milk
    1 1/2 cups Swiss or muenster, grated
    1 tsp kosher salt`, `
    Heat the oven to 375°F.
    Cook the onion and mushrooms in the butter until dry and golden. Stir in the spinach.
    Beat the eggs, milk and salt.
    Put the vegetables and cheese in the crust and pour the eggs over.
    Bake for 40 to 45 minutes, until the middle is set and 160°F. Let it cool for 10 minutes.`),
  make("penne-vodka", "Penne alla Vodka", "Main", "dairy", 6, 35, `
    1 lb penne
    2 tbsp olive oil
    1 onion, finely diced
    4 garlic cloves, minced
    1 can (6 oz) tomato paste
    1/3 cup vodka
    1 1/2 cups heavy cream
    1/2 cup parmesan, grated
    1 tsp kosher salt`, `
    Boil the penne in salted water. Save a cup of the water before draining.
    Cook the onion in the oil for 6 minutes. Add the garlic and tomato paste and cook until it darkens.
    Take the pan off the heat, add the vodka, then simmer for 3 minutes.
    Stir in the cream, salt and cheese. Toss with the pasta and enough of the water to make it silky.`),
  make("vegetable-lo-mein", "Vegetable Lo Mein", "Main", "pareve", 6, 30, `
    1 lb lo mein noodles or spaghetti
    3 tbsp oil
    3 carrots, cut in matchsticks
    1 red pepper, sliced
    8 oz mushrooms, sliced
    3 cups shredded cabbage
    4 garlic cloves, minced
    1/3 cup soy sauce
    1 tbsp brown sugar
    1 tbsp sesame oil`, `
    Boil the noodles, drain them and rinse them cold.
    Stir the soy sauce, sugar and sesame oil.
    Cook the vegetables in the oil over high heat for 5 minutes, so they stay crisp. Add the garlic for a minute.
    Add the noodles and sauce and toss until hot.`),

  // Sides
  make("potato-kugel", "Crispy Potato Kugel", "Sides", "pareve", 12, 105, `
    5 lb russet potatoes, peeled
    2 onions
    6 eggs
    1/2 cup oil
    1 tbsp kosher salt
    1/2 tsp black pepper`, `
    Put the oil in a 9 by 13 inch pan and heat it in the oven at 425°F.
    Beat the eggs with the salt and pepper in a big bowl.
    Grate the potatoes and onions, squeeze out some of the water, and stir them into the eggs quickly, before they turn gray.
    Carefully pour most of the hot oil into the bowl and mix. Pour it all back into the pan.
    Bake for 20 minutes, then lower the oven to 375°F and bake for an hour, until very brown.`, "The hot oil is what makes the edges crisp. Watch your hands."),
  make("noodle-kugel", "Sweet Lokshen Kugel", "Sides", "pareve", 12, 75, `
    12 oz wide egg noodles
    5 eggs
    3/4 cup sugar
    1/2 cup oil
    1 cup applesauce
    2 tsp vanilla
    1 tsp cinnamon
    1/2 cup raisins`, `
    Heat the oven to 350°F. Boil the noodles, drain them, and toss them with the oil.
    Beat the eggs, sugar, applesauce, vanilla and half of the cinnamon.
    Mix with the noodles and raisins and pour into a greased 9 by 13 inch pan.
    Sprinkle on the rest of the cinnamon and bake for 50 to 55 minutes, until set and golden.`),
  make("carrot-tzimmes", "Honey Carrot Tzimmes", "Sides", "pareve", 8, 60, `
    2 lb carrots, sliced
    2 sweet potatoes, cubed
    1 cup pitted prunes
    1 cup orange juice
    1/4 cup honey
    1/2 tsp cinnamon
    1 tsp kosher salt`, `
    Put everything in a wide pot and bring it to a boil.
    Cover and simmer on low for 40 minutes, until the vegetables are soft.
    Uncover and boil for a few minutes, until the liquid turns to syrup.`),
  make("roasted-potatoes", "Garlic Roasted Potatoes", "Sides", "pareve", 6, 55, `
    3 lb baby potatoes, halved
    1/4 cup olive oil
    1 tbsp garlic powder
    2 tsp paprika
    2 tsp kosher salt
    1/2 tsp black pepper`, `
    Heat the oven to 425°F with the pan inside.
    Toss the potatoes with the oil and spices.
    Spread them on the hot pan, cut side down, with space between them.
    Roast for 40 to 45 minutes without stirring for the first 25, until brown and crisp.`),
  make("rice-pilaf", "Rice with Toasted Noodles", "Sides", "pareve", 8, 35, `
    3 tbsp oil
    1/2 cup thin noodles, broken
    2 cups long grain rice, rinsed
    3 3/4 cups boiling water
    2 tsp kosher salt`, `
    Fry the noodles in the oil, stirring all the time, until they are the color of caramel.
    Add the rice and stir for 2 minutes.
    Pour in the boiling water and salt. Cover and cook on the lowest heat for 18 minutes.
    Leave it covered off the heat for 10 minutes, then fluff it with a fork.`),
  make("potato-latkes", "Potato Latkes", "Sides", "pareve", 6, 45, `
    2 lb russet potatoes, peeled
    1 onion
    2 eggs
    1/4 cup flour
    1 1/2 tsp kosher salt
    1 cup oil, for frying`, `
    Grate the potatoes and onion, wrap them in a towel, and squeeze out as much water as you can.
    Mix with the eggs, flour and salt.
    Heat the oil in a wide pan until a shred sizzles right away.
    Drop in big spoonfuls and flatten them. Fry for 3 to 4 minutes a side, until deep brown.
    Drain on a rack and eat them right away.`, "Not only for Chanukah. Pareve like this, they go with sour cream or with a meat meal, just not both."),
  make("kasha-varnishkes", "Kasha Varnishkes", "Sides", "pareve", 8, 50, `
    1/4 cup oil
    3 onions, sliced
    1 cup kasha
    1 egg, beaten
    2 cups boiling vegetable broth
    8 oz bow tie pasta
    2 tsp kosher salt`, `
    Fry the onions in the oil on medium-low for 25 minutes, until dark brown.
    Stir the kasha and egg in a dry pot over medium heat until the grains separate.
    Add the broth and half of the salt, cover, and cook on low for 10 minutes.
    Boil the pasta, then toss it with the kasha, the onions with all of their oil, and the rest of the salt.`),
  make("garlic-green-beans", "Garlic Green Beans", "Sides", "pareve", 6, 15, `
    2 lb green beans, trimmed
    2 tbsp olive oil
    5 garlic cloves, sliced
    1 tsp kosher salt
    1 tbsp lemon juice`, `
    Boil the beans in salted water for 3 minutes, then drain them and run cold water over them.
    Cook the garlic in the oil on low until pale gold.
    Add the beans and salt and toss over high heat for 3 minutes. Finish with the lemon juice.`),
  make("roasted-cauliflower-tahini", "Roasted Cauliflower with Tahini", "Sides", "pareve", 6, 45, `
    1 large cauliflower, cleaned and checked, cut in florets
    1/4 cup olive oil
    1 tsp cumin
    1 1/2 tsp kosher salt
    1/3 cup tahini
    2 tbsp lemon juice
    1/4 cup water
    2 tbsp parsley, chopped`, `
    Heat the oven to 450°F. Toss the cauliflower with the oil, cumin and a teaspoon of the salt.
    Roast for 30 minutes, until the edges are dark.
    Whisk the tahini, lemon juice, water and the rest of the salt until smooth and pourable.
    Drizzle it over the cauliflower and scatter on the parsley.`),
  make("couscous-vegetables", "Couscous with Roasted Vegetables", "Sides", "pareve", 8, 50, `
    2 zucchini, cubed
    2 red peppers, cubed
    1 eggplant, cubed
    1 red onion, cut in wedges
    1/4 cup olive oil
    2 cups pearl couscous
    2 1/2 cups boiling water
    2 tsp kosher salt
    3 tbsp lemon juice`, `
    Toss the vegetables with the oil and half of the salt. Roast at 425°F for 30 to 35 minutes.
    Cook the couscous in the boiling water with the rest of the salt, covered, for 10 minutes.
    Mix it with the vegetables and lemon juice. Good hot or at room temperature.`),

  // Desserts and cakes
  make("chocolate-chip-cookies", "Chewy Chocolate Chip Cookies", "Dessert", "pareve", 24, 30, `
    3/4 cup oil
    1 cup brown sugar
    1/2 cup sugar
    2 eggs
    2 tsp vanilla
    2 1/2 cups flour
    1 tsp baking soda
    3/4 tsp salt
    2 cups chocolate chips`, `
    Heat the oven to 350°F and line two pans.
    Beat the oil, both sugars, eggs and vanilla for a minute, until thick.
    Stir in the flour, baking soda and salt, and then the chocolate chips.
    Scoop onto the pans with space to spread.
    Bake for 9 to 11 minutes. They should look soft in the middle. Let them cool on the pan.`, "Check that the chocolate chips are pareve."),
  make("fudgy-brownies", "Fudgy Brownies", "Dessert", "pareve", 20, 45, `
    1 cup oil
    2 cups sugar
    4 eggs
    2 tsp vanilla
    1 cup flour
    1 cup cocoa powder
    1/2 tsp salt
    1 cup chocolate chips`, `
    Heat the oven to 350°F and line a 9 by 13 inch pan.
    Whisk the oil, sugar, eggs and vanilla hard for a minute, for a crackly top.
    Stir in the flour, cocoa and salt until just mixed. Fold in the chocolate chips.
    Bake for 25 to 28 minutes, until a toothpick comes out with a few crumbs. Cool before cutting.`),
  make("apple-crisp", "Apple Crisp", "Dessert", "pareve", 10, 65, `
    8 apples, peeled and sliced
    1/4 cup sugar
    2 tsp cinnamon
    2 tbsp lemon juice
    1 1/2 cups oats
    1 cup flour
    1 cup brown sugar
    1/2 cup oil
    1/4 tsp salt`, `
    Heat the oven to 350°F. Toss the apples with the sugar, lemon juice and half of the cinnamon in a 9 by 13 inch pan.
    Stir the oats, flour, brown sugar, salt, oil and the rest of the cinnamon until crumbly.
    Spread it over the apples and bake for 45 to 50 minutes, until brown and bubbling.`, "It warms up well, so it can be a side dish too."),
  make("mandelbrot", "Chocolate Chip Mandelbrot", "Dessert", "pareve", 30, 70, `
    3 eggs
    1 cup sugar
    3/4 cup oil
    2 tsp vanilla
    3 1/2 cups flour
    2 tsp baking powder
    1/2 tsp salt
    1 cup chocolate chips
    1 tbsp cinnamon sugar`, `
    Heat the oven to 350°F. Beat the eggs, sugar, oil and vanilla.
    Stir in the flour, baking powder and salt, and then the chocolate chips.
    With oiled hands, shape three flat logs on lined pans. Sprinkle with the cinnamon sugar.
    Bake for 25 minutes, until pale gold. Cool for 10 minutes and slice.
    Turn the slices on their sides and bake at 300°F for 15 minutes, until dry and crisp.`),
  make("lemon-bars", "Lemon Bars", "Dessert", "pareve", 20, 65, `
    2 1/4 cups flour
    1/2 cup powdered sugar
    3/4 cup oil
    4 eggs
    1 1/2 cups sugar
    1/2 cup lemon juice
    1 tbsp lemon zest`, `
    Heat the oven to 350°F and line a 9 by 13 inch pan.
    Mix two cups of the flour with the powdered sugar and oil. Press it into the pan and bake for 18 minutes.
    Whisk the eggs, sugar, lemon juice, zest and the last quarter cup of flour.
    Pour it over the hot crust and bake for 20 to 22 minutes, until it doesn't jiggle.
    Cool completely, then dust with more powdered sugar and cut.`),
  make("fruit-compote", "Warm Fruit Compote", "Dessert", "pareve", 8, 40, `
    4 apples, peeled and cubed
    3 pears, peeled and cubed
    2 cups frozen strawberries
    1 cup water
    1/3 cup sugar
    1 cinnamon stick`, `
    Put everything in a pot and bring it to a boil.
    Simmer, partly covered, for 25 minutes, until the fruit is soft but not mush.
    Take out the cinnamon stick. Serve it warm or cold.`),
  make("strawberry-sorbet", "Strawberry Sorbet", "Dessert", "pareve", 8, 15, `
    2 lb frozen strawberries
    1/2 cup sugar
    1/4 cup lemon juice
    1/4 cup water`, `
    Let the strawberries soften on the counter for 5 minutes.
    Blend everything, stopping to scrape the sides, until it is smooth and thick.
    Eat it right away, or freeze it for 4 hours to scoop.`),
  make("chocolate-babka", "Chocolate Babka", "Cake", "pareve", 16, 260, `
    3/4 cup warm water
    1 tbsp dry yeast
    1/2 cup sugar
    4 cups flour
    2 eggs
    1/2 cup oil
    1 tsp salt
    1 cup chocolate spread
    1/2 cup chocolate chips`, `
    Stir the yeast and a spoonful of the sugar into the water and wait 10 minutes.
    Add the rest of the sugar, the eggs, oil, salt and flour. Knead for 8 minutes and let it rise for an hour and a half.
    Halve the dough and roll each piece into a rectangle. Spread on the chocolate and scatter the chips.
    Roll each one up tightly, cut it down its length, and twist the two strands together, cut sides up.
    Set them in two lined loaf pans and let them rise for 45 minutes.
    Bake at 350°F for 35 to 40 minutes, covering with foil if the tops get dark.`, "Use a pareve chocolate spread, so it can come after a meat meal."),
  make("marble-cake", "Bubby's Marble Cake", "Cake", "pareve", 14, 75, `
    4 eggs
    2 cups sugar
    1 cup oil
    1 cup orange juice
    2 tsp vanilla
    3 cups flour
    1 tbsp baking powder
    1/2 tsp salt
    1/4 cup cocoa powder`, `
    Heat the oven to 350°F and grease a bundt pan well.
    Beat the eggs and sugar until pale. Beat in the oil, juice and vanilla.
    Stir in the flour, baking powder and salt until smooth.
    Pour two thirds of the batter into the pan. Stir the cocoa into the rest and spoon it over.
    Swirl once or twice with a knife. Bake for 50 to 55 minutes, until a toothpick comes out clean.`),
  make("honey-cake", "Spiced Honey Cake", "Cake", "pareve", 14, 75, `
    3 eggs
    1 cup honey
    3/4 cup sugar
    3/4 cup oil
    1 cup strong tea or coffee, cooled
    3 cups flour
    2 tsp baking powder
    1 tsp baking soda
    2 tsp cinnamon
    1/2 tsp ground ginger`, `
    Heat the oven to 325°F and line a 9 by 13 inch pan.
    Whisk the eggs, honey, sugar, oil and tea.
    Stir in the flour, baking powder, baking soda and spices until smooth. The batter is thin.
    Bake for 50 to 55 minutes, until it springs back in the middle.`, "Wrap it and wait a day. It gets softer and better."),
  make("classic-cheesecake", "Classic Cheesecake", "Cake", "dairy", 12, 120, `
    2 cups graham cracker crumbs
    1/2 cup butter, melted
    2 lb cream cheese, softened
    1 1/4 cups sugar
    1 cup sour cream
    1 tbsp vanilla
    4 eggs`, `
    Heat the oven to 325°F. Mix the crumbs and butter, press them into a 9 inch springform pan, and bake for 10 minutes.
    Beat the cream cheese and sugar until there are no lumps. Beat in the sour cream and vanilla.
    Add the eggs one at a time on low, just until mixed.
    Pour over the crust and bake for an hour, until the edge is set and the middle still wobbles.
    Turn off the oven, open the door a crack, and leave it for 30 minutes. Chill overnight.`),
  make("banana-bread", "Banana Chocolate Chip Bread", "Cake", "pareve", 10, 75, `
    4 very ripe bananas
    1/2 cup oil
    3/4 cup brown sugar
    2 eggs
    1 tsp vanilla
    1 3/4 cups flour
    1 tsp baking soda
    1/2 tsp salt
    1/2 cup chocolate chips`, `
    Heat the oven to 350°F and line a loaf pan.
    Mash the bananas. Stir in the oil, sugar, eggs and vanilla.
    Fold in the flour, baking soda and salt until just mixed, then the chocolate chips.
    Bake for 55 to 60 minutes, until a toothpick comes out clean.`),

  // Breakfast and drinks
  make("shakshuka", "Shakshuka", "Eggs", "pareve", 4, 35, `
    3 tbsp olive oil
    1 onion, diced
    2 red peppers, diced
    4 garlic cloves, minced
    2 tsp paprika
    1 tsp cumin
    1 can (28 oz) crushed tomatoes
    1 tsp kosher salt
    6 eggs
    2 tbsp parsley, chopped`, `
    Cook the onion and peppers in the oil for 10 minutes, until soft.
    Add the garlic, paprika and cumin for a minute. Add the tomatoes and salt and simmer for 10 minutes.
    Make six wells in the sauce and crack an egg into each.
    Cover and cook on low for 7 to 9 minutes, until the whites are firm and the yolks are how you like them.
    Top with the parsley and bring the pan to the table with bread.`, "Crumble feta on top if you want it milchig."),
  make("fluffy-pancakes", "Fluffy Pancakes", "Eggs", "dairy", 4, 25, `
    2 cups flour
    2 tbsp sugar
    1 tbsp baking powder
    1/2 tsp salt
    1 3/4 cups milk
    2 eggs
    1/4 cup butter, melted`, `
    Whisk the flour, sugar, baking powder and salt in one bowl, and the milk, eggs and butter in another.
    Pour the wet into the dry and stir just until mixed. Lumps are good.
    Let it rest for 5 minutes.
    Cook quarter cups of batter on a greased pan over medium heat. Flip when the bubbles pop and stay open.`),
  make("homemade-bagels", "Homemade Bagels", "Bagels", "pareve", 8, 120, `
    1 1/2 cups warm water
    2 tsp dry yeast
    2 tbsp honey
    4 cups bread flour
    2 tsp salt
    2 tbsp brown sugar, for the pot
    3 tbsp sesame seeds`, `
    Mix the water, yeast and honey. After 5 minutes, add the flour and salt and knead for 10 minutes. The dough is stiff.
    Let it rise for an hour. Divide it into 8 balls, poke a hole through each, and stretch it wide.
    Heat the oven to 425°F and bring a wide pot of water with the brown sugar to a boil.
    Boil the bagels for a minute on each side, then lift them onto a lined pan.
    Sprinkle on the seeds while they are wet and bake for 20 to 22 minutes, until brown.`),
  make("mint-lemonade", "Frozen Mint Lemonade", "Juice", "pareve", 6, 10, `
    1 cup lemon juice
    3/4 cup sugar
    2 cups cold water
    1 cup mint leaves, cleaned and checked
    5 cups ice`, `
    Blend the lemon juice, sugar, water and mint until the mint is in specks.
    Add the ice and blend until slushy.
    Taste it, add sugar if you need to, and drink it right away.`, "The real Israeli limonana."),
  make("iced-coffee", "Creamy Iced Coffee", "Juice", "dairy", 4, 10, `
    1/4 cup instant coffee
    1/3 cup sugar
    1/2 cup hot water
    4 cups cold milk
    3 cups ice
    1 tsp vanilla`, `
    Stir the coffee and sugar into the hot water until they dissolve.
    Pour it into a pitcher with the milk, vanilla and ice.
    Stir well, or blend it for an ice café.`),
];
