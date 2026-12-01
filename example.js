// Illustrative lunch and day, matching the example shown before JavaScript loads.
const target = 2300;
const earlierMeals = 1223;
const kcalPerGram = { chicken: 1.65, rice: 1.3, broccoli: 0.345 };
const example = document.querySelector("#example");
const editor = example.querySelector(".edit");
const foods = Array.from(editor.querySelectorAll("select"));
const total = example.querySelector("[data-meal-total]");
const logged = example.querySelector("[data-logged]");
const remaining = example.querySelector("[data-remaining]");

function updateEstimate() {
  const meal = foods.reduce((sum, field) => {
    const grams = Number(field.value);
    return sum + Math.round(grams * kcalPerGram[field.dataset.food]);
  }, 0);
  const day = earlierMeals + meal;
  total.textContent = meal.toLocaleString("en-US");
  logged.textContent = day.toLocaleString("en-US");
  remaining.textContent = String(Math.round((target - day) / 10) * 10);
}

editor.addEventListener("change", updateEstimate);
window.addEventListener("pageshow", updateEstimate);
updateEstimate();
editor.hidden = false;
