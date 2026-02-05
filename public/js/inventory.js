document.addEventListener("DOMContentLoaded", () => {
  // DOM Elements
  const inventoryList = document.getElementById("inventoryList");
  const loadingState = document.getElementById("loadingState");
  const emptyState = document.getElementById("emptyState");
  const petHeader = document.getElementById("petHeader");
  const totalItemsEl = document.getElementById("totalItems");
  const categoryFilters = document.getElementById("categoryFilters");
  const searchInput = document.getElementById("searchInput");
  const refreshBtn = document.getElementById("refreshBtn");
  const itemDetailsModal = document.getElementById("itemDetailsModal");
  const useItemBtn = document.getElementById("useItemBtn");
  
  // Pet info elements
  const petName = document.getElementById("petName");
  const happinessProgress = document.getElementById("happinessProgress");
  const happinessValue = document.getElementById("happinessValue");
  const petLevel = document.getElementById("petLevel");

  // Modal elements
  const itemModalTitle = document.getElementById("itemModalTitle");
  const itemModalIcon = document.getElementById("itemModalIcon");
  const itemModalDescription = document.getElementById("itemModalDescription");
  const itemModalQuantity = document.getElementById("itemModalQuantity");
  const itemModalCategory = document.getElementById("itemModalCategory");
  const itemModalEffects = document.getElementById("itemModalEffects");
  const itemModalUsage = document.getElementById("itemModalUsage");

  const token = localStorage.getItem("token");
  const currentUrl = window.location.origin || 'http://localhost:3000';
  const params = new URLSearchParams(window.location.search);
  const petId = params.get("petId");
  let selectedPet = null;
  let allItems = [];
  let filteredItems = [];
  let selectedItemId = null;

  // Initialize
  if (!token) {
    showWarning("Please login to view inventory.");
    loadingState.style.display = 'none';
    return;
  }

  if (petId) {
    loadPetInfo();
    petHeader.classList.remove("d-none");
  } else {
    showWarning("No pet selected. Showing all inventory items.");
    petHeader.classList.add("d-none");
  }

  loadInventory();

  // Event Listeners
  refreshBtn?.addEventListener("click", () => {
    if (petId) loadPetInfo();
    loadInventory();
  });

  categoryFilters?.addEventListener("click", (e) => {
    if (e.target.tagName === 'BUTTON') {
      // Remove active class from all buttons
      document.querySelectorAll('#categoryFilters .btn').forEach(btn => {
        btn.classList.remove('active');
      });
      // Add active to clicked button
      e.target.classList.add('active');
      filterItems();
    }
  });

  searchInput?.addEventListener('input', filterItems);

  useItemBtn?.addEventListener('click', () => {
    if (selectedItemId && petId) {
      useItem(selectedItemId);
    } else {
      showWarning("Please select a pet to use items on.");
    }
  });

  /* =======================
     LOAD PET INFO
  ======================= */
  function loadPetInfo() {
    fetchMethod(
      currentUrl + `/api/pets/${petId}`,
      (status, data) => {
        if (status === 200) {
          selectedPet = data;
          petName.textContent = data.pet_name || "Unnamed Pet";
          petLevel.textContent = data.level || 1;
          
          const happiness = data.happiness || 0;
          happinessProgress.style.width = `${happiness}%`;
          happinessValue.textContent = `${happiness}%`;
          
          // Update progress bar color based on happiness
          if (happiness < 30) {
            happinessProgress.className = "progress-bar bg-danger";
          } else if (happiness < 70) {
            happinessProgress.className = "progress-bar bg-warning";
          } else {
            happinessProgress.className = "progress-bar bg-success";
          }
        }
      },
      "GET",
      null,
      token
    );
  }

  /* =======================
     LOAD INVENTORY
  ======================= */
  function loadInventory() {
    loadingState.classList.remove("d-none");
    emptyState.classList.add("d-none");
    inventoryList.innerHTML = "";
    hideWarning();
    hideSuccess();

    fetchMethod(
      currentUrl + "/api/inventory",
      (status, data) => {
        loadingState.classList.add("d-none");
        
        if (status === 401) {
          showWarning("Session expired. Please login again.");
          localStorage.removeItem("token");
          setTimeout(() => window.location.href = "login.html", 2000);
          return;
        }
        
        if (status !== 200 || !Array.isArray(data)) {
          showWarning("Unable to load inventory. Please try again later.");
          emptyState.classList.remove("d-none");
          return;
        }

        allItems = data;
        totalItemsEl.textContent = data.length;
        
        if (data.length === 0) {
          emptyState.classList.remove("d-none");
          return;
        }

        // Sort by item type
        allItems.sort((a, b) => {
          const typeA = getItemType(a);
          const typeB = getItemType(b);
          if (typeA !== typeB) return typeA.localeCompare(typeB);
          return (a.item_name || '').localeCompare(b.item_name || '');
        });

        filterItems();
      },
      "GET",
      null,
      token
    );
  }

  /* =======================
     FILTER ITEMS
  ======================= */
  function filterItems() {
    const searchTerm = searchInput?.value.toLowerCase() || '';
    const activeCategory = document.querySelector('#categoryFilters .btn.active')?.dataset.category || 'all';
    
    filteredItems = allItems.filter(item => {
      const nameMatch = item.item_name?.toLowerCase().includes(searchTerm) || 
                       item.description?.toLowerCase().includes(searchTerm) || false;
      
      const categoryMatch = activeCategory === 'all' || getItemType(item) === activeCategory;
      
      return nameMatch && categoryMatch;
    });

    displayItems();
  }

  /* =======================
     DISPLAY ITEMS
  ======================= */
  function displayItems() {
    inventoryList.innerHTML = "";
    
    if (filteredItems.length === 0) {
      inventoryList.innerHTML = `
        <div class="col-12">
          <div class="alert alert-info text-center">
            <i class="bi bi-info-circle me-2"></i>
            No items found matching your criteria.
          </div>
        </div>
      `;
      return;
    }

    filteredItems.forEach((item) => {
      inventoryList.appendChild(createItemCard(item));
    });
  }

  /* =======================
     CREATE ITEM CARD
  ======================= */
  function createItemCard(item) {
    const col = document.createElement("div");
    col.className = "col-md-6 col-lg-4 col-xl-3";
    
    const itemType = getItemType(item);
    const itemIcon = getItemIcon(itemType);
    const effectsText = getEffectsText(item);
    const quantity = item.quantity || 1;
    
    col.innerHTML = `
      <div class="card item-card ${itemType}-item">
        <div class="quantity-badge">${quantity}</div>
        <div class="category-badge">
          <span class="badge bg-secondary badge-custom">${itemType.toUpperCase()}</span>
        </div>
        
        <div class="card-body">
          <div class="text-center mb-3">
            <div class="item-icon ${itemType}-icon">
              ${itemIcon}
            </div>
            <h6 class="card-title mb-2">${escapeHtml(item.item_name)}</h6>
          </div>
          
          <div class="item-effects mb-3 text-center">
            ${effectsText}
          </div>
          
          <p class="card-text text-muted small mb-3 text-center">
            ${escapeHtml(item.description || "A useful item for your pet")}
          </p>
          
          <div class="item-actions">
            <button class="btn btn-sm btn-outline-info flex-fill view-details-btn">
              <i class="bi bi-eye"></i> Details
            </button>
            ${petId ? `
              <button class="btn btn-sm btn-success flex-fill use-btn">
                <i class="bi bi-check-circle"></i> Use
              </button>
            ` : ''}
          </div>
        </div>
      </div>
    `;
    
    // Add event listeners
    const viewDetailsBtn = col.querySelector('.view-details-btn');
    const useBtn = col.querySelector('.use-btn');
    
    if (viewDetailsBtn) {
      viewDetailsBtn.addEventListener('click', () => {
        openItemDetails(item);
      });
    }
    
    if (useBtn) {
      useBtn.addEventListener('click', () => {
        if (petId) {
          useItem(item.inventory_id || item.id);
        }
      });
    }
    
    return col;
  }

  /* =======================
     OPEN ITEM DETAILS MODAL
  ======================= */
  function openItemDetails(item) {
    const itemType = getItemType(item);
    const effectsText = getEffectsText(item, true);
    
    itemModalTitle.textContent = item.item_name;
    itemModalIcon.innerHTML = getItemIcon(itemType);
    itemModalIcon.className = `item-icon ${itemType}-icon fs-1 mb-3`;
    itemModalDescription.textContent = item.description || "A useful item for your pet";
    itemModalQuantity.textContent = item.quantity || 1;
    itemModalCategory.textContent = itemType.charAt(0).toUpperCase() + itemType.slice(1);
    itemModalEffects.innerHTML = effectsText;
    
    if (petId) {
      itemModalUsage.textContent = `Use this item on "${selectedPet?.pet_name || "your pet"}" to gain its benefits.`;
    } else {
      itemModalUsage.textContent = "Select a pet from 'My Pets' page to use this item.";
    }
    
    selectedItemId = item.inventory_id || item.id;
    
    const modal = new bootstrap.Modal(itemDetailsModal);
    modal.show();
  }

  /* =======================
     USE ITEM
  ======================= */
  function useItem(inventoryId) {
    if (!petId) {
      showWarning("Please select a pet first.");
      return;
    }
    
    if (!confirm("Use this item on your pet?")) {
      return;
    }
    
    fetchMethod(
      currentUrl + "/api/inventory/use",
      (status, response) => {
        if (status === 200 || status === 201) {
          showSuccess("Item used successfully! Check your pet's stats.");
          
          // Refresh data
          loadPetInfo();
          loadInventory();
          
          // Close modal
          const modal = bootstrap.Modal.getInstance(itemDetailsModal);
          if (modal) modal.hide();
        } else {
          showWarning(response?.message || "Failed to use item. Please try again.");
        }
      },
      "POST",
      {
        inventory_id: inventoryId,
        pet_id: petId
      },
      token
    );
  }

  /* =======================
     HELPER FUNCTIONS
  ======================= */
  function getItemType(item) {
    if (item.happiness_boost > 0 && item.exp_boost > 0) return "boost";
    if (item.happiness_boost > 0) return "food";
    if (item.exp_boost > 0) return "boost";
    if (item.category) return item.category.toLowerCase();
    return "accessory";
  }

  function getItemIcon(type) {
    const icons = {
      'food': '🍖',
      'toy': '🎾',
      'boost': '⚡',
      'accessory': '🎀',
      'default': '📦'
    };
    return icons[type] || icons.default;
  }

  function getEffectsText(item, detailed = false) {
    let text = '';
    
    if (item.happiness_boost > 0) {
      text += detailed ? 
        `<div class="mb-2"><i class="bi bi-heart-fill text-danger me-2"></i>+${item.happiness_boost} Happiness</div>` :
        `<div class="badge bg-danger mb-1">❤️ +${item.happiness_boost}</div>`;
    }
    
    if (item.exp_boost > 0) {
      text += detailed ?
        `<div><i class="bi bi-star-fill text-warning me-2"></i>+${item.exp_boost} EXP</div>` :
        `<div class="badge bg-warning">⭐ +${item.exp_boost}</div>`;
    }
    
    return text || '<span class="text-muted">No special effects</span>';
  }

  function showWarning(msg) {
    const warningCard = document.getElementById("warningCard");
    const warningText = document.getElementById("warningText");
    
    if (warningText && warningCard) {
      warningText.textContent = msg;
      warningCard.classList.remove("d-none");
    }
    
    console.warn("Warning:", msg);
  }

  function hideWarning() {
    const warningCard = document.getElementById("warningCard");
    if (warningCard) warningCard.classList.add("d-none");
  }

  function showSuccess(msg) {
    const successCard = document.getElementById("successCard");
    const successText = document.getElementById("successText");
    
    if (successText && successCard) {
      successText.textContent = msg;
      successCard.classList.remove("d-none");
    }
    
    console.log("Success:", msg);
    
    setTimeout(hideSuccess, 5000);
  }

  function hideSuccess() {
    const successCard = document.getElementById("successCard");
    if (successCard) successCard.classList.add("d-none");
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

  // Make helper functions globally accessible
  window.hideWarning = hideWarning;
  window.hideSuccess = hideSuccess;
});