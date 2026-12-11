"use strict";

const FAVORITES_KEY = "northStarBakeryFavorites";
const CONTACT_KEY = "northStarBakeryContactDraft";

const bakeryItems = [
  { id: "signature-loaf", name: "Signature Loaf", category: "Bread" },
  { id: "pastry-box", name: "Pastry Box", category: "Pastries and cookies" },
  { id: "celebration-cake", name: "Celebration Cake", category: "Cake" }
];

const validationRules = {
  name: { minimum: 2, message: "Please enter at least 2 characters for your name." },
  email: { pattern: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: "Enter a valid email address, such as name@example.com." },
  kind: { message: "Choose a request type." },
  details: { minimum: 10, message: "Please provide at least 10 characters about your request." }
};

let favoriteIds = loadFavorites();

function readStorage(key, fallback) {
  try {
    const storedValue = localStorage.getItem(key);
    return storedValue ? JSON.parse(storedValue) : fallback;
  } catch (error) {
    return fallback;
  }
}

function writeStorage(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

function loadFavorites() {
  const savedIds = readStorage(FAVORITES_KEY, []);
  return Array.isArray(savedIds)
    ? savedIds.filter((id) => bakeryItems.some((item) => item.id === id))
    : [];
}

function getFavoriteItems() {
  return bakeryItems.filter((item) => favoriteIds.includes(item.id));
}

function saveFavorites() {
  writeStorage(FAVORITES_KEY, favoriteIds);
}

function toggleFavorite(productId) {
  if (favoriteIds.includes(productId)) {
    favoriteIds = favoriteIds.filter((id) => id !== productId);
  } else {
    favoriteIds = [...favoriteIds, productId];
  }
  saveFavorites();
  renderFavorites();
}

function renderFavorites() {
  const list = document.querySelector("#favorites-list");
  const status = document.querySelector("#favorites-status");
  if (!list || !status) return;

  const favoriteItems = getFavoriteItems();
  list.replaceChildren();
  favoriteItems.forEach((item) => {
    const listItem = document.createElement("li");
    listItem.textContent = `${item.name} — ${item.category}`;
    list.append(listItem);
  });

  status.textContent = favoriteItems.length === 0
    ? "You have not saved any favorites yet."
    : `${favoriteItems.length} favorite ${favoriteItems.length === 1 ? "item" : "items"} saved for your next visit.`;

  document.querySelectorAll(".favorite-button").forEach((button) => {
    const item = bakeryItems.find((entry) => entry.id === button.dataset.productId);
    const selected = favoriteIds.includes(button.dataset.productId);
    button.textContent = `${selected ? "Remove" : "Add"} ${item.name} ${selected ? "from" : "to"} favorites`;
    button.setAttribute("aria-pressed", String(selected));
    button.closest(".product-card").classList.toggle("is-favorite", selected);
  });

  const clearButton = document.querySelector("#clear-favorites");
  if (clearButton) clearButton.disabled = favoriteItems.length === 0;
}

function setupFavoritesFeature() {
  if (!document.querySelector("#favorites-list")) return;
  document.querySelectorAll(".favorite-button").forEach((button) => {
    button.addEventListener("click", () => toggleFavorite(button.dataset.productId));
  });
  document.querySelector("#clear-favorites").addEventListener("click", () => {
    favoriteIds = [];
    saveFavorites();
    renderFavorites();
  });
  renderFavorites();
}

function showError(field, message) {
  const errorElement = document.querySelector(`#${field.id}-error`);
  field.setAttribute("aria-invalid", String(Boolean(message)));
  if (errorElement) errorElement.textContent = message;
}

function validateField(field) {
  const value = field.value.trim();
  let message = "";
  if (field.id === "name" && value.length < validationRules.name.minimum) {
    message = validationRules.name.message;
  } else if (field.id === "email" && !validationRules.email.pattern.test(value)) {
    message = validationRules.email.message;
  } else if (field.id === "kind" && !value) {
    message = validationRules.kind.message;
  } else if (field.id === "details" && value.length < validationRules.details.minimum) {
    message = validationRules.details.message;
  }
  showError(field, message);
  return !message;
}

function saveContactDraft(form) {
  const contactDraft = {
    name: form.elements.name.value.trim(),
    email: form.elements.email.value.trim()
  };
  writeStorage(CONTACT_KEY, contactDraft);
}

function restoreContactDraft(form) {
  const contactDraft = readStorage(CONTACT_KEY, { name: "", email: "" });
  if (contactDraft.name) form.elements.name.value = contactDraft.name;
  if (contactDraft.email) form.elements.email.value = contactDraft.email;
}

function showSavedFavorites(form) {
  const favoriteItems = getFavoriteItems();
  const note = document.querySelector("#saved-favorites-note");
  if (!note || favoriteItems.length === 0) return;
  note.hidden = false;
  document.querySelector("#saved-favorites-text").textContent = favoriteItems
    .map((item) => item.name)
    .join(", ");
  document.querySelector("#add-favorites-to-request").addEventListener("click", () => {
    const summary = `I would like to preorder: ${favoriteItems.map((item) => item.name).join(", ")}.`;
    form.elements.details.value = summary;
    form.elements.kind.value = "preorder";
    validateField(form.elements.kind);
    validateField(form.elements.details);
    form.elements.details.focus();
  });
}

function validateForm(form) {
  const fields = [form.elements.name, form.elements.email, form.elements.kind, form.elements.details];
  return fields.map(validateField).every(Boolean);
}

function setupRequestForm() {
  const form = document.querySelector("#bakery-request-form");
  if (!form) return;

  restoreContactDraft(form);
  showSavedFavorites(form);

  [form.elements.name, form.elements.email].forEach((field) => {
    field.addEventListener("input", () => saveContactDraft(form));
  });
  [form.elements.name, form.elements.email, form.elements.kind, form.elements.details]
    .forEach((field) => field.addEventListener("blur", () => validateField(field)));

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const status = document.querySelector("#form-status");
    status.classList.remove("success");
    if (!validateForm(form)) {
      status.textContent = "Please correct the highlighted fields before continuing.";
      form.querySelector('[aria-invalid="true"]').focus();
      return;
    }
    saveContactDraft(form);
    status.textContent = "Your request looks complete and is ready for the bakery.";
    status.classList.add("success");
  });
}

document.addEventListener("DOMContentLoaded", () => {
  setupFavoritesFeature();
  setupRequestForm();
});
