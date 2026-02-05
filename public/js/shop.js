document.addEventListener("DOMContentLoaded", () => {
  const shopList = document.getElementById("shopList");
  const emptyShopState = document.getElementById("emptyShopState");
  const noResultsState = document.getElementById("noResultsState");
  const loadingState = document.getElementById("loadingState");
  const warningCard = document.getElementById("warningCard");
  const warningText = document.getElementById("warningText");
  const refreshShopBtn = document.getElementById("refreshShopBtn");
  const refreshBalanceBtn = document.getElementById("refreshBalanceBtn");
  const searchInput = document.getElementById("searchInput");
  const categoryFilter = document.getElementById("categoryFilter");
  const sortFilter = document.getElementById("sortFilter");
  const priceRange = document.getElementById("priceRange");
  const priceRangeValue = document.getElementById("priceRangeValue");
  const showOnlyAffordable = document.getElementById("showOnlyAffordable");
  const showOnSale = document.getElementById("showOnSale");
  const clearFiltersBtn = document.getElementById("clearFiltersBtn");
  const userPointsEl = document.getElementById("userPoints");
  const balanceDisplay = document.getElementById("balanceDisplay");
  const filteredCount = document.getElementById("filteredCount");
  const cartButton = document.getElementById("cartButton");
  const cartCount = document.getElementById("cartCount");
  const viewCartBtn = document.getElementById("viewCartBtn");
  const wishlistBtn = document.getElementById("wishlistBtn");
  const viewWishlistBtn = document.getElementById("viewWishlistBtn");
  const featuredSection = document.getElementById("featuredSection");
  const featuredItems = document.getElementById("featuredItems");
  
  // Stats elements
  const totalItemsEl = document.getElementById("totalItems");
  const cheapestItemEl = document.getElementById("cheapestItem");
  const affordableItemsEl = document.getElementById("affordableItems");
  const saleItemsEl = document.getElementById("saleItems");

  const token = localStorage.getItem("token");
  const currentUrl = window.location.origin || 'http://localhost:3000';

  // Data
  let userPoints = 0;
  let allItems = [];
  let filteredItems = [];
  let featuredItemsList = [];
  let cart = []; // Simple cart array (no localStorage)
  let ownedSpeciesIds = new Set(); // Track owned pets
  let userPets = []; // User's current pets

  // ======================= CUTE PET IMAGES =======================
  const petImages = {
    1: "images/pets/fox.jpg",
    2: "images/pets/bunny.jpg",
    3: "images/pets/turtle.jpg",
    4: "images/pets/owl.jpg",
    5: "images/pets/capybara.jpg",
    6: "images/pets/puppy.jpg",
    7: "images/pets/deer.jpg",
    8: "images/pets/cat.jpg",
    9: "images/pets/phoenix.jpg",
    10: "images/pets/dragon.jpg"
  };

  // Fallback emojis
  const petEmojis = {
    1: "🦊", 2: "🐰", 3: "🐢", 4: "🦉", 5: "🦫",
    6: "🐶", 7: "🦌", 8: "🐱", 9: "🦚", 10: "🐉"
  };

  // Initialize
  if (token) {
    loadUserPoints();
    loadUserPets(); // Load user's pets first
    loadShopItems();
    updateCartDisplay();
  } else {
    showWarning("Please login to access the shop and purchase items.");
    loadShopItems(); 
  }

  if(!token){
    loadShopItems()
  }
  // Event Listeners
  refreshShopBtn?.addEventListener("click", () => {
    if (token) loadUserPets();
    loadShopItems();
  });
  
  refreshBalanceBtn?.addEventListener("click", loadUserPoints);
  searchInput?.addEventListener("input", filterItems);
  categoryFilter?.addEventListener("change", filterItems);
  sortFilter?.addEventListener("change", filterItems);
  priceRange?.addEventListener("input", updatePriceRange);
  priceRange?.addEventListener("change", filterItems);
  showOnlyAffordable?.addEventListener("change", filterItems);
  showOnSale?.addEventListener("change", filterItems);
  clearFiltersBtn?.addEventListener("click", clearFilters);
  cartButton?.addEventListener("click", openCartModal);
  viewCartBtn?.addEventListener("click", openCartModal);

  // Remove wishlist button listeners
  if (wishlistBtn) wishlistBtn.style.display = 'none';
  if (viewWishlistBtn) viewWishlistBtn.style.display = 'none';

  // Purchase modal setup
  document.getElementById("confirmPurchaseBtn")?.addEventListener("click", confirmPurchase);
  document.getElementById("addToWishlistBtn")?.remove(); // Remove wishlist button
  document.getElementById("quantity")?.addEventListener("input", updatePurchaseTotal);
  
  // Cart modal setup
  document.getElementById("checkoutBtn")?.addEventListener("click", checkoutCart);

  /* =======================
     LOAD USER POINTS
  ======================= */
  function loadUserPoints() {
    if (!token) return;

    fetchMethod(
      currentUrl + "/api/player/points",
      (status, data) => {
        if (status === 200 && typeof data?.points === "number") {
          userPoints = data.points;
          userPointsEl.textContent = userPoints;
          balanceDisplay.textContent = userPoints;
          updateStats();
        }
      },
      "GET",
      null,
      token
    );
  }

  /* =======================
     LOAD USER'S PETS
  ======================= */
  function loadUserPets() {
    if (!token) return;
    
    fetchMethod(
      currentUrl + "/api/pets",
      (status, data) => {
        if (status === 200 && Array.isArray(data)) {
          userPets = data;
          ownedSpeciesIds.clear();
          
          // Add all owned pet species to owned set
          data.forEach(pet => {
            if (pet.species_id) {
              ownedSpeciesIds.add(pet.species_id);
            }
          });
        }
      },
      "GET",
      null,
      token
    );
  }

  /* =======================
     LOAD SHOP ITEMS
  ======================= */
  function loadShopItems() {
  loadingState.classList.remove("d-none");
  shopList.innerHTML = "";
  emptyShopState.classList.add("d-none");
  noResultsState.classList.add("d-none");
  hideWarning();

  // Determine if we should send token
  const useToken = token ? token : null;
  const shouldSendToken = !!token; // Only send token if user is logged in

  fetchMethod(
    currentUrl + "/api/shop",
    (status, data) => {
      loadingState.classList.add("d-none");
      
      if (status === 401) {
        // API requires login, show public view with login prompt
        showPublicShopWithLoginPrompt();
        return;
      }
      
      if (status !== 200 || !Array.isArray(data)) {
        showWarning("Unable to load shop items. Please try again later.");
        emptyShopState.classList.remove("d-none");
        return;
      }

      allItems = data;
      
      // Only filter out owned pets if user is logged in
      if (token) {
        allItems = allItems.filter(item => {
          // If it's a pet (has species_id), check if already owned
          if (item.species_id) {
            const isOwned = ownedSpeciesIds.has(item.species_id);
            return !isOwned; // Remove owned pets from shop
          }
          return true; // Keep non-pet items
        });
      }
      
      // Find featured items
      featuredItemsList = allItems.filter(item => 
        item.on_sale || (item.rating && item.rating >= 4) || item.is_featured
      ).slice(0, 4);
      
      if (featuredItemsList.length > 0) {
        featuredSection.classList.remove("d-none");
        displayFeaturedItems();
      } else {
        featuredSection.classList.add("d-none");
      }
      
      if (token) {
        updateStats();
      }
      filterItems();
    },
    "GET",
    null,
    useToken  // Send token if exists, null if not
  );
}

/* =======================
   SHOW PUBLIC SHOP WITH LOGIN PROMPT
======================= */
function showPublicShopWithLoginPrompt() {
  loadingState.classList.add("d-none");
  
  // Clear shop list and show login prompt
  shopList.innerHTML = '';
  emptyShopState.classList.remove("d-none");
  emptyShopState.innerHTML = `
    <div class="text-center py-5">
      <div class="display-4 mb-3">🔒</div>
      <h4>Shop Preview</h4>
      <p class="text-muted mb-4">Please login to browse the full shop and make purchases</p>
      <div class="d-flex justify-content-center gap-3">
        <a href="login.html" class="btn btn-primary">Login</a>
        <a href="register.html" class="btn btn-outline-primary">Register</a>
      </div>
      <div class="mt-4 pt-4 border-top">
        <h6 class="mb-3">✨ Featured Items Preview:</h6>
        <div class="row">
          <div class="col-md-3 col-6 mb-3">
            <div class="card">
              <div class="card-body text-center">
                <div class="display-6">🐾</div>
                <h6 class="mt-2">Mystery Pet</h6>
                <div class="badge bg-warning text-dark">100 pts</div>
              </div>
            </div>
          </div>
          <div class="col-md-3 col-6 mb-3">
            <div class="card">
              <div class="card-body text-center">
                <div class="display-6">🍖</div>
                <h6 class="mt-2">Pet Food</h6>
                <div class="badge bg-warning text-dark">50 pts</div>
              </div>
            </div>
          </div>
          <div class="col-md-3 col-6 mb-3">
            <div class="card">
              <div class="card-body text-center">
                <div class="display-6">⭐</div>
                <h6 class="mt-2">EXP Boost</h6>
                <div class="badge bg-warning text-dark">75 pts</div>
              </div>
            </div>
          </div>
          <div class="col-md-3 col-6 mb-3">
            <div class="card">
              <div class="card-body text-center">
                <div class="display-6">🎁</div>
                <h6 class="mt-2">Special Item</h6>
                <div class="badge bg-warning text-dark">150 pts</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  `;
  
  // Hide features that require login
  featuredSection.classList.add("d-none");
  if (cartButton) cartButton.style.display = 'none';
  if (refreshBalanceBtn) refreshBalanceBtn.style.display = 'none';
  if (showOnlyAffordable) showOnlyAffordable.disabled = true;
}
  /* =======================
     DISPLAY FEATURED ITEMS
  ======================= */
  function displayFeaturedItems() {
    featuredItems.innerHTML = "";
    
    featuredItemsList.forEach((item) => {
      featuredItems.appendChild(createFeaturedCard(item));
    });
  }

  function createFeaturedCard(item) {
    const col = document.createElement("div");
    col.className = "col-md-3 col-6";
    
    const price = item.on_sale ? Math.round(item.price * (1 - item.discount / 100)) : item.price;
    const isPet = item.species_id !== undefined;
    const emoji = isPet ? (petEmojis[item.species_id] || "🐾") : getItemEmoji(item.category);
    const imageUrl = isPet ? petImages[item.species_id] : null;
    
    col.innerHTML = `
      <div class="card featured-item h-100">
        ${item.on_sale ? `<div class="sale-badge">SALE ${item.discount}%</div>` : ''}
        ${isPet ? `<div class="pet-badge">🐾 PET</div>` : ''}
        <div class="card-body text-center">
          <div class="item-image-container mb-2" style="height: 80px; overflow: hidden; border-radius: 8px;">
            ${imageUrl ? 
              `<img src="${imageUrl}" class="img-fluid h-100 w-100" alt="${escapeHtml(item.item_name)}" style="object-fit: cover;">` : 
              `<div class="display-6 d-flex align-items-center justify-content-center h-100">${emoji}</div>`
            }
          </div>
          <h6 class="card-title mb-1">${escapeHtml(item.item_name)}</h6>
          ${item.on_sale ? `
            <div class="text-muted text-decoration-line-through small">${item.price} pts</div>
          ` : ''}
          <div class="badge bg-warning text-dark fs-6">${price} pts</div>
          <button class="btn btn-sm btn-primary mt-2 w-100 buy-featured-btn" 
                  data-item-id="${item.item_id}" 
                  data-is-pet="${isPet}">
            ${isPet ? 'Adopt Now' : 'Quick Buy'}
          </button>
        </div>
      </div>
    `;
    
    col.querySelector('.buy-featured-btn').addEventListener('click', (e) => {
      const itemId = e.target.dataset.itemId;
      const isPet = e.target.dataset.isPet === 'true';
      const itemData = allItems.find(i => i.item_id == itemId);
      if (itemData) {
        if (isPet) {
          openAdoptPetModal(itemId, itemData.item_name, price, itemData);
        } else {
          openPurchaseModal(itemId, itemData.item_name, price, itemData);
        }
      }
    });
    
    return col;
  }

  /* =======================
     FILTER ITEMS
  ======================= */
  function filterItems() {
    const searchTerm = searchInput?.value.toLowerCase() || '';
    const selectedCategory = categoryFilter?.value || '';
    const maxPrice = parseInt(priceRange?.value) || 1000;
    
    filteredItems = allItems.filter(item => {
      const isPet = item.species_id !== undefined;
      const category = isPet ? 'pet' : (item.category || getItemCategory(item));
      
      const nameMatch = item.item_name?.toLowerCase().includes(searchTerm) || 
                       item.description?.toLowerCase().includes(searchTerm) || false;
      
      const categoryMatch = !selectedCategory || 
                          category?.toLowerCase() === selectedCategory;
      
      const priceMatch = (item.price || 0) <= maxPrice;
      
      const affordableMatch = !showOnlyAffordable?.checked || userPoints >= (item.price || 0);
      
      const saleMatch = !showOnSale?.checked || item.on_sale;
      
      // Pets should already be filtered out if owned, but double-check
      if (isPet && ownedSpeciesIds.has(item.species_id)) {
        return false;
      }
      
      return nameMatch && categoryMatch && priceMatch && affordableMatch && saleMatch;
    });

    // Sort items
    const sortValue = sortFilter?.value || 'name_asc';
    filteredItems.sort((a, b) => {
      switch(sortValue) {
        case 'name_asc':
          return (a.item_name || '').localeCompare(b.item_name || '');
        case 'name_desc':
          return (b.item_name || '').localeCompare(a.item_name || '');
        case 'price_asc':
          return (a.price || 0) - (b.price || 0);
        case 'price_desc':
          return (b.price || 0) - (a.price || 0);
        default:
          return 0;
      }
    });

    displayItems();
  }

  /* =======================
     DISPLAY FILTERED ITEMS
  ======================= */
  function displayItems() {
    shopList.innerHTML = "";
    
    if (filteredItems.length === 0) {
      emptyShopState.classList.add("d-none");
      noResultsState.classList.remove("d-none");
      filteredCount.textContent = "Showing 0 items";
      return;
    }

    noResultsState.classList.add("d-none");
    emptyShopState.classList.add("d-none");
    filteredCount.textContent = `Showing ${filteredItems.length} item${filteredItems.length !== 1 ? 's' : ''}`;

    filteredItems.forEach((item) => {
      shopList.appendChild(createShopCard(item));
    });
  }

  /* =======================
     UPDATE STATISTICS
  ======================= */
  function updateStats() {
    if (!allItems.length) return;

    const total = allItems.length;
    const cheapest = Math.min(...allItems.map(item => item.price || 0));
    const affordable = allItems.filter(item => userPoints >= (item.price || 0)).length;
    const saleItems = allItems.filter(item => item.on_sale).length;

    totalItemsEl.textContent = total;
    cheapestItemEl.textContent = cheapest;
    affordableItemsEl.textContent = affordable;
    saleItemsEl.textContent = saleItems;
  }

  /* =======================
     UPDATE PRICE RANGE DISPLAY
  ======================= */
  function updatePriceRange() {
    const value = priceRange.value;
    priceRangeValue.textContent = `0-${value}`;
  }

  /* =======================
     CLEAR ALL FILTERS
  ======================= */
  function clearFilters() {
    searchInput.value = '';
    categoryFilter.value = '';
    sortFilter.value = 'name_asc';
    priceRange.value = 1000;
    showOnlyAffordable.checked = false;
    showOnSale.checked = false;
    
    updatePriceRange();
    filterItems();
  }

  /* =======================
     SHOP CARD COMPONENT (NO WISHLIST)
  ======================= */
  function createShopCard(item) {
    const col = document.createElement("div");
    col.className = "col-md-6 col-lg-4 col-xl-3";

    const itemId = item.item_id;
    const name = item.item_name || "Unknown Item";
    const description = item.description || "A useful item for your pets";
    const price = item.on_sale ? Math.round(item.price * (1 - item.discount / 100)) : item.price;
    const originalPrice = item.price;
    const happinessBoost = item.happiness_boost || 0;
    const expBoost = item.exp_boost || 0;
    
    // Check if it's a pet
    const isPet = item.species_id !== undefined;
    const speciesId = item.species_id;
    const rarity = item.rarity || "common";
    const wellnessFocus = item.wellness_focus || "general";
    
    const category = isPet ? "pet" : (item.category || getItemCategory(item));
    const emoji = isPet ? (petEmojis[speciesId] || "🐾") : getItemEmoji(category);
    const imageUrl = isPet ? petImages[speciesId] : null;
    const rating = item.rating || 0;

    const canAfford = userPoints >= price;
    const isLoggedIn = !!token;

    // Build effects text
    let effectsText = '';
    if (isPet) {
      effectsText = `
        <div class="d-flex gap-2 mb-2 justify-content-center">
          <span class="badge bg-info">${rarity.toUpperCase()}</span>
          <span class="badge bg-secondary">${wellnessFocus}</span>
        </div>
      `;
    } else {
      if (happinessBoost > 0) effectsText += `<div class="mb-1">❤️ +${happinessBoost} Happiness</div>`;
      if (expBoost > 0) effectsText += `<div>⭐ +${expBoost} EXP</div>`;
    }

    // Build button (NO WISHLIST BUTTON)
    let buttonHtml = '';
    if (!isLoggedIn) {
      buttonHtml = `<button class="btn btn-secondary w-100" disabled>Login to Buy</button>`;
    } else if (canAfford) {
      if (isPet) {
        buttonHtml = `
          <div class="d-grid">
            <button class="btn btn-primary adopt-btn" 
                    data-item-id="${itemId}" 
                    data-species-id="${speciesId}">
              🏡 Adopt for ${price} pts
            </button>
          </div>
        `;
      } else {
        buttonHtml = `
          <div class="d-grid gap-2">
            <button class="btn btn-primary add-to-cart-btn" 
                    data-item-id="${itemId}" 
                    data-item-name="${escapeHtml(name)}" 
                    data-item-price="${price}">
              🛒 Add to Cart
            </button>
            <button class="btn btn-outline-success quick-buy-btn" 
                    data-item-id="${itemId}" 
                    data-item-name="${escapeHtml(name)}" 
                    data-item-price="${price}">
              ⚡ Quick Buy
            </button>
          </div>
        `;
      }
    } else {
      buttonHtml = `<button class="btn btn-secondary w-100" disabled>Need ${price - userPoints} more pts</button>`;
    }

    col.innerHTML = `
      <div class="card shop-card h-100 ${canAfford ? '' : 'unaffordable'} ${isPet ? 'pet-card' : ''}">
        ${item.on_sale ? `<div class="sale-badge">${item.discount}% OFF</div>` : ''}
        ${isPet ? `<div class="pet-badge">🐾 PET</div>` : ''}
        
        <div class="card-body d-flex flex-column">
          <div class="d-flex justify-content-between align-items-start mb-2">
            <h5 class="card-title mb-0 flex-grow-1">${escapeHtml(name)}</h5>
            <!-- REMOVED WISHLIST BUTTON -->
          </div>
          
          <div class="text-center mb-3">
            <div class="item-image-container" style="height: 150px; overflow: hidden; border-radius: 8px; background: #f8f9fa;">
              ${imageUrl ? 
                `<img src="${imageUrl}" class="img-fluid h-100 w-100" alt="${escapeHtml(name)}" style="object-fit: cover;">` : 
                `<div class="item-emoji display-6 d-flex align-items-center justify-content-center h-100">${emoji}</div>`
              }
            </div>
          </div>
          
          <p class="card-text text-muted small mb-3 flex-grow-1">
            ${escapeHtml(description)}
          </p>
          
          ${effectsText ? `
            <div class="item-effects mb-3">
              ${effectsText}
            </div>
          ` : ''}
          
          ${rating > 0 ? `
            <div class="item-rating mb-3">
              ${'★'.repeat(Math.floor(rating))}${'☆'.repeat(5 - Math.floor(rating))}
              <small class="text-muted">(${rating.toFixed(1)})</small>
            </div>
          ` : ''}
          
          <div class="d-flex justify-content-between align-items-center mb-3">
            ${item.on_sale ? `
              <div>
                <div class="text-decoration-line-through text-muted">${originalPrice} pts</div>
                <div class="badge bg-warning text-dark fs-6">${price} pts</div>
              </div>
            ` : `
              <div class="badge bg-warning text-dark fs-6">${price} pts</div>
            `}
            
            ${canAfford ? 
              '<span class="badge bg-success">Can Afford</span>' : 
              '<span class="badge bg-danger">Too Expensive</span>'}
          </div>
          
          <div class="mt-auto">
            ${buttonHtml}
          </div>
        </div>
      </div>
    `;

    // Add event listeners
    if (isPet) {
      const adoptBtn = col.querySelector('.adopt-btn');
      if (adoptBtn) {
        adoptBtn.addEventListener('click', () => {
          openAdoptPetModal(itemId, name, price, item);
        });
      }
    } else {
      const addToCartBtn = col.querySelector('.add-to-cart-btn');
      const quickBuyBtn = col.querySelector('.quick-buy-btn');
      
      if (addToCartBtn) {
        addToCartBtn.addEventListener('click', (e) => {
          addToCart(itemId, name, price, item);
        });
      }
      
      if (quickBuyBtn) {
        quickBuyBtn.addEventListener('click', (e) => {
          openPurchaseModal(itemId, name, price, item);
        });
      }
    }

    return col;
  }

  /* =======================
     ADOPT PET MODAL
  ======================= */
  function openAdoptPetModal(itemId, petName, petPrice, petData) {
    const speciesId = petData.species_id;
    const modal = document.getElementById("purchaseModal");
    
    // Update modal for pet adoption
    modal.querySelector('.modal-header').className = 'modal-header bg-info text-white';
    modal.querySelector('.modal-title').innerHTML = '🏡 Adopt a Pet';
    
    document.getElementById("purchaseItemId").value = itemId;
    document.getElementById("purchaseItemPrice").value = petPrice;
    document.getElementById("itemName").textContent = petName;
    document.getElementById("itemPriceDisplay").textContent = `${petPrice} pts`;
    document.getElementById("itemEmoji").textContent = petEmojis[speciesId] || "🐾";
    document.getElementById("currentBalance").textContent = `${userPoints} pts`;
    
    // Hide quantity controls for pets
    document.getElementById("quantity").style.display = 'none';
    document.getElementById("quantity").value = 1;
    document.querySelectorAll('[onclick*="updateQuantity"]').forEach(btn => btn.style.display = 'none');
    document.querySelector('.form-text').style.display = 'none';
    
    // Remove wishlist button from modal
    const wishlistBtn = document.getElementById("addToWishlistBtn");
    if (wishlistBtn) wishlistBtn.style.display = 'none';
    
    // Set pet image
    const imageContainer = document.getElementById("itemImageContainer");
    if (petImages[speciesId]) {
      imageContainer.innerHTML = `
        <img src="${petImages[speciesId]}" 
             class="img-fluid rounded" 
             alt="${escapeHtml(petName)}" 
             style="max-height: 250px; width: 100%; object-fit: cover;">
      `;
    } else {
      imageContainer.innerHTML = `<div class="display-1">${petEmojis[speciesId] || "🐾"}</div>`;
    }
    
    // Set pet details
    const detailsHtml = `
      <div class="item-details">
        <p class="mb-3">${petData.description || "A wonderful companion for your wellness journey!"}</p>
        
        <div class="row mb-3">
          <div class="col-6">
            <div class="card bg-light h-100">
              <div class="card-body text-center">
                <div class="display-6">⭐</div>
                <div class="fw-bold">${petData.rarity || "Common"}</div>
                <small>Rarity</small>
              </div>
            </div>
          </div>
          <div class="col-6">
            <div class="card bg-light h-100">
              <div class="card-body text-center">
                <div class="display-6">🎯</div>
                <div class="fw-bold">${petData.wellness_focus || "General"}</div>
                <small>Focus Area</small>
              </div>
            </div>
          </div>
        </div>
        
        <div class="alert alert-success">
          <strong>Special Benefits:</strong>
          <ul class="mb-0 mt-2">
            <li>Unlocks pet-specific challenges</li>
            <li>Boosts points for related activities</li>
            <li>Track your wellness progress together</li>
          </ul>
        </div>
      </div>
    `;
    document.getElementById("itemDetails").innerHTML = detailsHtml;
    
    // Update purchase total (always 1 for pets)
    updatePurchaseTotal();
    
    // Change confirm button text
    const confirmBtn = document.getElementById("confirmPurchaseBtn");
    confirmBtn.textContent = `Adopt for ${petPrice} pts`;
    confirmBtn.className = "btn btn-success";
    
    new bootstrap.Modal(modal).show();
  }

  /* =======================
     CART FUNCTIONS (SIMPLIFIED - NO LOCALSTORAGE)
  ======================= */
  function addToCart(itemId, itemName, itemPrice, itemData) {
    const existingItem = cart.find(item => item.id == itemId);
    
    if (existingItem) {
      if (existingItem.quantity >= 10) {
        alert("Maximum quantity (10) already in cart.");
        return;
      }
      existingItem.quantity += 1;
    } else {
      cart.push({
        id: itemId,
        name: itemName,
        price: itemPrice,
        quantity: 1,
        data: itemData
      });
    }
    
    updateCartDisplay();
    showSuccess(`Added "${itemName}" to cart!`);
  }

  function updateCartDisplay() {
    const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);
    cartCount.textContent = totalItems;
  }

  function openCartModal() {
    const cartItemsEl = document.getElementById("cartItems");
    const emptyCartEl = document.getElementById("emptyCart");
    
    if (cart.length === 0) {
      cartItemsEl.innerHTML = '';
      emptyCartEl.classList.remove("d-none");
    } else {
      emptyCartEl.classList.add("d-none");
      cartItemsEl.innerHTML = cart.map((item, index) => `
        <div class="card mb-2">
          <div class="card-body">
            <div class="d-flex justify-content-between align-items-center">
              <div>
                <h6 class="mb-1">${escapeHtml(item.name)}</h6>
                <div class="badge bg-warning text-dark">${item.price} pts each</div>
              </div>
              <div class="d-flex align-items-center gap-3">
                <div class="input-group" style="width: 120px;">
                  <button class="btn btn-outline-secondary btn-sm" onclick="window.updateCartQuantity(${index}, -1)">-</button>
                  <input type="text" class="form-control form-control-sm text-center" value="${item.quantity}" readonly>
                  <button class="btn btn-outline-secondary btn-sm" onclick="window.updateCartQuantity(${index}, 1)">+</button>
                </div>
                <div class="fw-bold">${item.price * item.quantity} pts</div>
                <button class="btn btn-outline-danger btn-sm" onclick="window.removeFromCart(${index})">×</button>
              </div>
            </div>
          </div>
        </div>
      `).join('');
    }
    
    // Update totals
    const cartTotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    const remaining = userPoints - cartTotal;
    
    document.getElementById("cartTotal").textContent = `${cartTotal} pts`;
    document.getElementById("cartBalance").textContent = `${userPoints} pts`;
    document.getElementById("cartRemaining").textContent = `${remaining} pts`;
    
    const checkoutBtn = document.getElementById("checkoutBtn");
    if (remaining < 0) {
      checkoutBtn.disabled = true;
      checkoutBtn.textContent = "Not Enough Points";
    } else {
      checkoutBtn.disabled = false;
      checkoutBtn.textContent = "Checkout Now";
    }
    
    new bootstrap.Modal(document.getElementById("cartModal")).show();
  }

  // Make cart functions globally accessible
  window.updateCartQuantity = function(index, change) {
    const item = cart[index];
    const newQuantity = item.quantity + change;
    
    if (newQuantity < 1) {
      window.removeFromCart(index);
      return;
    }
    
    if (newQuantity > 10) {
      alert("Maximum quantity is 10.");
      return;
    }
    
    item.quantity = newQuantity;
    updateCartDisplay();
    openCartModal();
  };

  window.removeFromCart = function(index) {
    const itemName = cart[index].name;
    cart.splice(index, 1);
    updateCartDisplay();
    showSuccess(`Removed "${itemName}" from cart!`);
    
    if (cart.length === 0) {
      const emptyCartEl = document.getElementById("emptyCart");
      const cartItemsEl = document.getElementById("cartItems");
      cartItemsEl.innerHTML = '';
      emptyCartEl.classList.remove("d-none");
    } else {
      openCartModal();
    }
  };

  function checkoutCart() {
    const cartTotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    
    if (cartTotal > userPoints) {
      alert("Not enough points to complete purchase.");
      return;
    }
    
    if (!confirm(`Checkout ${cart.length} item${cart.length !== 1 ? 's' : ''} for ${cartTotal} points?`)) {
      return;
    }
    
    let processed = 0;
    let failed = [];
    
    cart.forEach(item => {
      for (let i = 0; i < item.quantity; i++) {
        fetchMethod(
          currentUrl + "/api/shop/buy",
          (status, response) => {
            processed++;
            
            if (status !== 200 && status !== 201) {
              failed.push(item.name);
            }
            
            if (processed === cart.reduce((sum, item) => sum + item.quantity, 0)) {
              if (failed.length === 0) {
                alert(`✅ Checkout successful! Purchased ${cart.length} item${cart.length !== 1 ? 's' : ''} for ${cartTotal} points.`);
                cart = [];
                updateCartDisplay();
                loadUserPoints();
                loadShopItems();
                bootstrap.Modal.getInstance(document.getElementById("cartModal")).hide();
              } else {
                alert(`Partially successful. Failed to purchase: ${failed.join(', ')}`);
              }
            }
          },
          "POST",
          { item_id: item.id },
          token
        );
      }
    });
  }

  /* =======================
     PURCHASE ITEM (for regular items)
  ======================= */
  function openPurchaseModal(itemId, itemName, itemPrice, item) {
    document.getElementById("purchaseItemId").value = itemId;
    document.getElementById("purchaseItemPrice").value = itemPrice;
    document.getElementById("itemName").textContent = itemName;
    document.getElementById("itemPriceDisplay").textContent = `${itemPrice} pts`;
    document.getElementById("itemEmoji").textContent = getItemEmoji(item.category);
    document.getElementById("currentBalance").textContent = `${userPoints} pts`;
    document.getElementById("quantity").value = 1;
    
    // Remove wishlist button from modal
    const wishlistBtn = document.getElementById("addToWishlistBtn");
    if (wishlistBtn) wishlistBtn.style.display = 'none';
    
    // Set item image
    const imageContainer = document.getElementById("itemImageContainer");
    if (item.image_url) {
      imageContainer.innerHTML = `<img src="${item.image_url}" class="img-fluid rounded" alt="${escapeHtml(itemName)}" style="max-height: 200px;">`;
    } else {
      imageContainer.innerHTML = `<div class="display-1">${getItemEmoji(item.category)}</div>`;
    }
    
    // Set item details
    const detailsHtml = `
      <div class="item-details">
        ${item.description ? `<p class="mb-3">${escapeHtml(item.description)}</p>` : ''}
        <div class="row">
          ${item.happiness_boost > 0 ? `
            <div class="col-6">
              <div class="card bg-light">
                <div class="card-body text-center">
                  <div class="display-6">❤️</div>
                  <div>+${item.happiness_boost} Happiness</div>
                </div>
              </div>
            </div>
          ` : ''}
          ${item.exp_boost > 0 ? `
            <div class="col-6">
              <div class="card bg-light">
                <div class="card-body text-center">
                  <div class="display-6">⭐</div>
                  <div>+${item.exp_boost} EXP</div>
                </div>
              </div>
            </div>
          ` : ''}
        </div>
        ${item.bulk_discount ? `
          <div class="alert alert-success mt-3">
            <strong>Bulk Discount:</strong> Buy ${item.bulk_quantity}+ and get ${item.bulk_discount}% off!
          </div>
        ` : ''}
      </div>
    `;
    document.getElementById("itemDetails").innerHTML = detailsHtml;
    
    updatePurchaseTotal();
    new bootstrap.Modal(document.getElementById("purchaseModal")).show();
  }

  // Make quantity update function globally accessible
  window.updateQuantity = function(change) {
    const quantityInput = document.getElementById("quantity");
    let newQuantity = parseInt(quantityInput.value) + change;
    
    if (newQuantity < 1) newQuantity = 1;
    if (newQuantity > 10) newQuantity = 10;
    
    quantityInput.value = newQuantity;
    updatePurchaseTotal();
  };

  function updatePurchaseTotal() {
    const itemPrice = parseInt(document.getElementById("purchaseItemPrice").value);
    const quantity = parseInt(document.getElementById("quantity").value) || 1;
    const itemId = document.getElementById("purchaseItemId").value;
    const item = allItems.find(i => i.item_id == itemId);
    
    let totalCost = itemPrice * quantity;
    if (item && item.bulk_discount && quantity >= item.bulk_quantity) {
      totalCost = Math.round(totalCost * (1 - item.bulk_discount / 100));
      const discountInfo = document.getElementById("bulkDiscountInfo");
      discountInfo.classList.remove("d-none");
      discountInfo.textContent = `Bulk discount applied: ${item.bulk_discount}% off!`;
    } else {
      const discountInfo = document.getElementById("bulkDiscountInfo");
      if (discountInfo) discountInfo.classList.add("d-none");
    }
    
    const remaining = userPoints - totalCost;
    
    document.getElementById("totalCost").textContent = totalCost;
    const remainingEl = document.getElementById("remainingBalance");
    if (remainingEl) remainingEl.textContent = remaining;
    
    const confirmBtn = document.getElementById("confirmPurchaseBtn");
    if (remaining < 0) {
      confirmBtn.disabled = true;
      confirmBtn.textContent = "Not Enough Points";
    } else {
      confirmBtn.disabled = false;
      confirmBtn.textContent = `Buy ${quantity} for ${totalCost} pts`;
    }
  }

  /* =======================
     CONFIRM PURCHASE (UPDATED FOR PETS)
  ======================= */
  function confirmPurchase() {
    const itemId = document.getElementById("purchaseItemId").value;
    const itemName = document.getElementById("itemName").textContent;
    const itemPrice = parseInt(document.getElementById("purchaseItemPrice").value);
    const quantity = parseInt(document.getElementById("quantity").value) || 1;
    const totalCost = parseInt(document.getElementById("totalCost").textContent);
    
    const item = allItems.find(i => i.item_id == itemId);
    const isPet = item?.species_id !== undefined;

    if (isPet) {
      // Pet adoption
      if (!confirm(`Adopt "${itemName}" as your new pet?\n\nCost: ${itemPrice} points`)) {
        return;
      }

      fetchMethod(
        currentUrl + "/api/shop/buy",
        (status, response) => {
          if (status === 200 || status === 201) {
            // Success!
            alert(`🎉 Congratulations! You adopted ${itemName}!`);
            
            // Close modal
            bootstrap.Modal.getInstance(document.getElementById("purchaseModal")).hide();
            
            // Add to owned pets and refresh
            ownedSpeciesIds.add(item.species_id);
            
            // Reload everything
            loadUserPoints();
            loadUserPets();
            loadShopItems(); // This will filter out the adopted pet
            
          } else if (status === 409) {
            alert(`You already have a ${itemName}!`);
            ownedSpeciesIds.add(item.species_id);
            loadShopItems();
          } else {
            alert("Failed to adopt pet. Please try again.");
          }
        },
        "POST",
        { 
          item_id: itemId,
          quantity: 1
        },
        token
      );
      
      return;
    }

    // Regular item purchase
    if (quantity < 1 || quantity > 10) {
      alert("Quantity must be between 1 and 10.");
      return;
    }

    if (!confirm(`Purchase ${quantity} ${itemName}${quantity > 1 ? 's' : ''}?\n\nTotal: ${totalCost} points`)) {
      return;
    }

    // Process regular item purchase
    let processed = 0;
    let success = true;
    
    const processPurchase = () => {
      fetchMethod(
        currentUrl + "/api/shop/buy",
        (status, response) => {
          processed++;
          
          if (status !== 200 && status !== 201) {
            success = false;
          }
          
          if (processed === quantity) {
            if (success) {
              bootstrap.Modal.getInstance(document.getElementById("purchaseModal")).hide();
              alert(`✅ Purchase successful! ${quantity} ${itemName}${quantity > 1 ? 's' : ''} added to your inventory.`);
              loadUserPoints();
              loadShopItems();
              updateCartDisplay();
            } else {
              alert(`Partially successful. Some items may not have been purchased.`);
            }
          }
        },
        "POST",
        { 
          item_id: itemId,
          quantity: 1
        },
        token
      );
    };
    
    for (let i = 0; i < quantity; i++) {
      processPurchase();
    }
  }

  /* =======================
     HELPER FUNCTIONS
  ======================= */
  function getItemCategory(item) {
    if (item.species_id !== undefined) return "pet";
    if (item.happiness_boost > 0 && item.exp_boost > 0) return "boost";
    if (item.happiness_boost > 0) return "food";
    if (item.exp_boost > 0) return "boost";
    if (item.category) return item.category;
    return "accessory";
  }

  function getItemEmoji(category) {
    const emojis = {
      'food': '🍖',
      'toy': '🎾',
      'accessory': '🎀',
      'boost': '⚡',
      'special': '🎁',
      'pet': '🐾',
      'default': '🛍️'
    };
    return emojis[category?.toLowerCase()] || emojis.default;
  }

  function showWarning(msg) {
    warningText.textContent = msg;
    warningCard.classList.remove("d-none");
  }

  function hideWarning() {
    warningCard.classList.add("d-none");
  }

  function showSuccess(msg) {
    const successEl = document.createElement('div');
    successEl.className = 'alert alert-success alert-dismissible fade show position-fixed top-0 end-0 m-3';
    successEl.style.zIndex = '9999';
    successEl.innerHTML = `
      <div class="d-flex align-items-center">
        <span class="me-2">✅</span>
        <span>${msg}</span>
        <button type="button" class="btn-close ms-auto" onclick="this.parentElement.parentElement.remove()"></button>
      </div>
    `;
    document.body.appendChild(successEl);
    
    setTimeout(() => {
      if (successEl.parentElement) {
        successEl.remove();
      }
    }, 3000);
  }

  function escapeHtml(text) {
    if (!text) return '';
    return String(text)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#039;");
  }
});