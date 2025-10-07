// nutrition.js — helper utilities (minimal for now)
// (primary nutrition logic implemented in recipeDetail.js via analyzeNutrition)
export function caloriesPerServing(totalCalories, servings) {
  if (!servings || servings <= 0) return totalCalories;
  return Math.round(totalCalories / servings);
}
