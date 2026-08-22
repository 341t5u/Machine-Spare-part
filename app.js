// =====================================================
// APPLICATION STATE
// =====================================================

const state = {
  products: [],
  cart: [],
  category: "All",
  search: "",
};

// =====================================================
// HTML ELEMENTS
// =====================================================

const productList = document.querySelector("#product-lists");
const cartItems = document.querySelector("#cart-items");
const cartTotal = document.querySelector("#cart-total");
const categoryButtons = document.querySelectorAll(".category-btn");

// Slider
const slider = document.querySelector(".slider");
const slides = document.querySelectorAll(".slide");
const dots = document.querySelectorAll(".dot");
const prev = document.querySelector("#prev");
const next = document.querySelector("#next");

// Search
const searchInput = document.querySelector("#search-input");
const searchBtn = document.querySelector("#search-btn");

// Payment
const payBtn = document.querySelector("#pay-btn");
const paymentModal = document.querySelector("#payment-modal");
const closePayment = document.querySelector("#close-payment");
const paymentForm = document.querySelector("#payment-form");

const customerName = document.querySelector("#customer-name");
const customerPhone = document.querySelector("#customer-phone");
const deliveryRequired = document.querySelector("#delivery-required");

const nameError = document.querySelector("#name-error");
const phoneError = document.querySelector("#phone-error");

const paymentTotal = document.querySelector("#payment-total");

// =====================================================
// IMAGE SLIDER
// =====================================================

let currentSlide = 0;
let autoSlide = null;

function showSlide(index) {
  if (!slides.length || !slider) {
    return;
  }

  if (index < 0) {
    currentSlide = slides.length - 1;
  } else if (index >= slides.length) {
    currentSlide = 0;
  } else {
    currentSlide = index;
  }

  const slidePosition = currentSlide * (100 / slides.length);

  slider.style.transform = `translateX(-${slidePosition}%)`;

  dots.forEach(function (dot) {
    dot.classList.remove("active");
  });

  if (dots[currentSlide]) {
    dots[currentSlide].classList.add("active");
  }
}

function startAutoSlide() {
  if (!slides.length) {
    return;
  }

  autoSlide = setInterval(function () {
    showSlide(currentSlide + 1);
  }, 4000);
}

function stopAutoSlide() {
  clearInterval(autoSlide);
}

if (next) {
  next.addEventListener("click", function () {
    stopAutoSlide();
    showSlide(currentSlide + 1);
  });
}

if (prev) {
  prev.addEventListener("click", function () {
    stopAutoSlide();
    showSlide(currentSlide - 1);
  });
}

dots.forEach(function (dot, index) {
  dot.addEventListener("click", function () {
    stopAutoSlide();
    showSlide(index);
  });
});

startAutoSlide();

// =====================================================
// LOCAL STORAGE - CART
// =====================================================

function loadCartFromStorage() {
  const savedCart = localStorage.getItem("cart");

  if (!savedCart) {
    return;
  }

  try {
    const cartData = JSON.parse(savedCart);

    // New cart format
    if (cartData.items) {
      state.cart = cartData.items;
    } else {
      // Support old cart format
      state.cart = cartData;
    }
  } catch (error) {
    console.error("Could not load cart:", error);
    state.cart = [];
  }
}

function saveCartToStorage() {
  const cartData = {
    items: state.cart,
    total: calculateCartTotal(),
  };

  localStorage.setItem("cart", JSON.stringify(cartData));
}

// =====================================================
// LOAD PRODUCTS
// =====================================================

async function loadProducts() {
  try {
    const response = await fetch("data/parts.json");

    if (!response.ok) {
      throw new Error(`HTTP error: ${response.status}`);
    }

    state.products = await response.json();

    renderProducts();
    renderCart();
  } catch (error) {
    console.error("Could not load products:", error);

    productList.innerHTML = `
      <p>Failed to load products.</p>
      <p>${error.message}</p>
    `;
  }
}

// =====================================================
// SEARCH
// =====================================================

function performSearch() {
  state.search = searchInput.value.trim();

  renderProducts();
}

if (searchBtn) {
  searchBtn.addEventListener("click", performSearch);
}

if (searchInput) {
  searchInput.addEventListener("keydown", function (event) {
    if (event.key === "Enter") {
      performSearch();
    }
  });
}

// =====================================================
// FILTER PRODUCTS
// =====================================================

function getFilteredProducts() {
  let products = state.products;

  // Category filter
  if (state.category !== "All") {
    products = products.filter(function (product) {
      return product.category === state.category;
    });
  }

  // Search filter
  if (state.search !== "") {
    const searchTerm = state.search.toLowerCase();

    products = products.filter(function (product) {
      return product.name.toLowerCase().includes(searchTerm);
    });
  }

  return products;
}

// =====================================================
// RENDER PRODUCTS
// =====================================================

function renderProducts() {
  productList.innerHTML = "";

  const products = getFilteredProducts();

  if (products.length === 0) {
    productList.innerHTML = `
      <p>No products found.</p>
    `;

    return;
  }

  products.forEach(function (product) {
    const card = document.createElement("div");

    card.className = "product-card";

    card.innerHTML = `
      <img
        src="images/${product.image}"
        alt="${product.name}"
        class="product-image"
      >

      <h3>${product.name}</h3>

      <p>${product.description}</p>

      <p>
        <strong>Category:</strong>
        ${product.category}
      </p>

      <p>
        <strong>Compatible Machine:</strong>
        ${product.compatibleMachine}
      </p>

      <p>
        <strong>Price:</strong>
        ${product.price} ETB
      </p>

      <p>
        <strong>Status:</strong>
        ${product.inStock ? "In Stock" : "Out of Stock"}
      </p>

      <button
        class="add-cart-btn"
        data-id="${product.id}"
        ${!product.inStock ? "disabled" : ""}
      >
        ${product.inStock ? "Add to Cart" : "Out of Stock"}
      </button>
    `;

    productList.appendChild(card);
  });
}

// =====================================================
// CART
// =====================================================

function addToCart(productId) {
  const product = state.products.find(function (product) {
    return product.id === productId;
  });

  if (!product || !product.inStock) {
    return;
  }

  const existingItem = state.cart.find(function (item) {
    return item.id === productId;
  });

  if (existingItem) {
    existingItem.qty++;
  } else {
    state.cart.push({
      id: product.id,
      name: product.name,
      price: product.price,
      qty: 1,
    });
  }

  saveCartToStorage();
  renderCart();
}

function increaseQuantity(productId) {
  const item = state.cart.find(function (item) {
    return item.id === productId;
  });

  if (!item) {
    return;
  }

  item.qty++;

  saveCartToStorage();
  renderCart();
}

function decreaseQuantity(productId) {
  const item = state.cart.find(function (item) {
    return item.id === productId;
  });

  if (!item) {
    return;
  }

  item.qty--;

  if (item.qty <= 0) {
    removeFromCart(productId);
    return;
  }

  saveCartToStorage();
  renderCart();
}

function removeFromCart(productId) {
  state.cart = state.cart.filter(function (item) {
    return item.id !== productId;
  });

  saveCartToStorage();
  renderCart();
}

// =====================================================
// CART TOTAL
// =====================================================

function calculateCartTotal() {
  return state.cart.reduce(function (total, item) {
    return total + item.price * item.qty;
  }, 0);
}

// =====================================================
// RENDER CART
// =====================================================
function renderCart() {
  if (state.cart.length === 0) {
    cartItems.innerHTML = `
      <p>Your cart is empty.</p>
    `;

    cartTotal.textContent = "0";
    return;
  }

  cartItems.innerHTML = "";

  state.cart.forEach(function (item) {
    const subtotal = item.price * item.qty;

    const itemElement = document.createElement("div");

    itemElement.className = "cart-item";

    itemElement.innerHTML = `
      <div class="cart-product">
        <h3>${item.name}</h3>
      </div>

      <div class="cart-price">
        <p>Price: ${item.price.toLocaleString()} ETB</p>
        <p>Subtotal: ${subtotal.toLocaleString()} ETB</p>
      </div>

      <div class="quantity-controls">

        <button
          class="decrease-btn"
          data-id="${item.id}"
        >
          −
        </button>

        <span class="cart-quantity">
          ${item.qty}
        </span>

        <button
          class="increase-btn"
          data-id="${item.id}"
        >
          +
        </button>

        <button
          class="remove-cart-btn"
          data-id="${item.id}"
        >
          🗑
        </button>

      </div>
    `;

    cartItems.appendChild(itemElement);
  });

  // Calculate total
  const total = calculateCartTotal();

  // Display total
  cartTotal.textContent = total.toLocaleString();
}
// =====================================================
// PRODUCT BUTTON EVENTS
// =====================================================

productList.addEventListener("click", function (event) {
  const button = event.target.closest(".add-cart-btn");

  if (!button) {
    return;
  }

  const productId = Number(button.dataset.id);

  addToCart(productId);
});

// =====================================================
// CART BUTTON EVENTS
// =====================================================

cartItems.addEventListener("click", function (event) {
  const button = event.target.closest("button");

  if (!button) {
    return;
  }

  const productId = Number(button.dataset.id);

  if (button.classList.contains("increase-btn")) {
    increaseQuantity(productId);
  }

  if (button.classList.contains("decrease-btn")) {
    decreaseQuantity(productId);
  }

  if (button.classList.contains("remove-cart-btn")) {
    removeFromCart(productId);
  }
});

// =====================================================
// CATEGORY BUTTONS
// =====================================================

categoryButtons.forEach(function (button) {
  button.addEventListener("click", function () {
    state.category = button.dataset.category;

    categoryButtons.forEach(function (btn) {
      btn.classList.remove("active");
    });

    button.classList.add("active");

    renderProducts();
  });
});
// =====================================================
// PAYMENT MODAL
// =====================================================

function openPaymentModal() {
  if (state.cart.length === 0) {
    alert("Your cart is empty.");
    return;
  }

  const total = calculateCartTotal();

  console.log("Opening payment modal");
  console.log("Cart:", state.cart);
  console.log("Calculated total:", total);

  paymentTotal.textContent = total.toLocaleString();

  clearPaymentErrors();

  paymentModal.style.display = "flex";
}

function closePaymentModal() {
  paymentModal.style.display = "none";
}

function clearPaymentErrors() {
  nameError.textContent = "";
  phoneError.textContent = "";
}

if (payBtn) {
  payBtn.addEventListener("click", openPaymentModal);
}

if (closePayment) {
  closePayment.addEventListener("click", closePaymentModal);
}

if (paymentModal) {
  paymentModal.addEventListener("click", function (event) {
    if (event.target === paymentModal) {
      closePaymentModal();
    }
  });
}

// =====================================================
// PAYMENT VALIDATION
// =====================================================

function validatePaymentForm() {
  let valid = true;

  clearPaymentErrors();

  const name = customerName.value.trim();
  const phone = customerPhone.value.trim();

  // Name validation
  if (name === "") {
    nameError.textContent = "Name is required.";
    valid = false;
  } else if (name.length < 2) {
    nameError.textContent = "Name must be at least 2 characters.";
    valid = false;
  }

  // Phone validation
  if (phone === "") {
    phoneError.textContent = "Phone number is required.";
    valid = false;
  } else if (!/^09\d{8}$/.test(phone)) {
    phoneError.textContent = "Enter a valid Ethiopian phone number.";
    valid = false;
  }

  return valid;
}

// =====================================================
// PAYMENT FORM SUBMIT
// =====================================================

if (paymentForm) {
  paymentForm.addEventListener("submit", function (event) {
    event.preventDefault();

    console.log("CONFIRM ORDER CLICKED");

    const isValid = validatePaymentForm();

    console.log("Form valid:", isValid);

    if (!isValid) {
      return;
    }

    saveOrder();
  });
}

// =====================================================
// SAVE ORDER
// =====================================================

function saveOrder() {
  const total = calculateCartTotal();

  const order = {
    name: customerName.value.trim(),

    phone: customerPhone.value.trim(),
    deliveryRequired: deliveryRequired.checked,

    total: total,

    items: state.cart.map(function (item) {
      return {
        name: item.name,
        price: item.price,
        qty: item.qty,
      };
    }),

    status: "Order Confirmed",
  };

  // ===================================================
  // SAVE ORDER
  // ===================================================

  const orders = JSON.parse(localStorage.getItem("orders")) || [];

  orders.push(order);

  localStorage.setItem("orders", JSON.stringify(orders));

  // ===================================================
  // CLEAR CART
  // ===================================================

  state.cart = [];

  localStorage.removeItem("cart");

  renderCart();

  // ===================================================
  // RESET FORM
  // ===================================================

  paymentForm.reset();

  // ===================================================
  // CLOSE MODAL
  // ===================================================

  closePaymentModal();

  // ===================================================
  // SUCCESS MESSAGE
  // ===================================================

  alert(
    "Order confirmed successfully!\n\n" +
      "Customer: " +
      order.name +
      "\n" +
      "Total: " +
      order.total.toLocaleString() +
      " ETB",
  );

  console.log("Order saved:", order);
}
loadCartFromStorage();
loadProducts();
