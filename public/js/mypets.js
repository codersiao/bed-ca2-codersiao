document.addEventListener("DOMContentLoaded", () => {
  const token = localStorage.getItem("token");
  const currentUrl = window.currentUrl || window.location.origin;
  
  // DOM Elements
  let petsList = document.getElementById("petsList");
  if (!petsList) {
    petsList = document.getElementById("petList");
  }
  
  const warningCard = document.getElementById("warningCard");
  const warningText = document.getElementById("warningText");
  const successCard = document.getElementById("successCard");
  const successText = document.getElementById("successText");
  const refreshPetsBtn = document.getElementById("refreshPetsBtn");
  const totalPetsEl = document.getElementById("totalPets");
  const averageLevelEl = document.getElementById("averageLevel");
  const averageHappinessEl = document.getElementById("averageHappiness");
  const totalExpEl = document.getElementById("totalExp");
  const petsCountEl = document.getElementById("petsCount");
  const currentPointsEl = document.getElementById("currentPoints");
  const happinessTimerEl = document.getElementById("happinessTimer");
  
  // Data
  let userPets = [];
  let inventoryItems = [];
  let foodItems = [];
  let xpItems = [];
  
  // Happiness decay settings
  const HAPPINESS_DECAY_TIME = 5 * 60 * 1000; // 5 minutes in milliseconds
  const HAPPINESS_DECAY_AMOUNT = 5; // Decrease happiness by 5% every 5 minutes
  let happinessDecayInterval = null;
  let lastDecayTime = null;

  // Initialize
  if (token) {
    loadUserPoints();
    loadUserPets();
    loadInventoryItems();
    startHappinessDecayTimer();
  } else {
    showWarning("Please login to view your pets.");
  }

  // Event Listeners
  refreshPetsBtn?.addEventListener("click", () => {
    loadUserPoints();
    loadUserPets();
    loadInventoryItems();
  });

  /* =======================
     HAPPINESS DECAY TIMER SYSTEM
  ======================= */
  function startHappinessDecayTimer() {
    if (!token || happinessDecayInterval) return;
    
    // Load last decay time from localStorage (user-specific)
    const userId = getCurrentUserIdFromToken();
    const lastDecayKey = `user_${userId}_last_happiness_decay`;
    lastDecayTime = parseInt(localStorage.getItem(lastDecayKey)) || Date.now();
    
    // Save initial time if not set
    if (!localStorage.getItem(lastDecayKey)) {
      localStorage.setItem(lastDecayKey, Date.now().toString());
    }
    
    // Start the timer
    happinessDecayInterval = setInterval(updateHappinessDecay, 1000); // Update every second
    
    // Initial update
    updateHappinessDecay();
  }

  function updateHappinessDecay() {
    if (!token || !lastDecayTime) return;
    
    const now = Date.now();
    const timeSinceLastDecay = now - lastDecayTime;
    const timeUntilNextDecay = HAPPINESS_DECAY_TIME - timeSinceLastDecay;
    
    // Update timer display
    if (happinessTimerEl) {
      if (timeUntilNextDecay <= 0) {
        happinessTimerEl.textContent = "Happiness decreasing now...";
        happinessTimerEl.className = "text-danger";
        
        // Trigger happiness decay
        applyHappinessDecay();
      } else {
        const minutes = Math.floor(timeUntilNextDecay / (60 * 1000));
        const seconds = Math.floor((timeUntilNextDecay % (60 * 1000)) / 1000);
        happinessTimerEl.textContent = `Next happiness decrease in: ${minutes}:${seconds.toString().padStart(2, '0')}`;
        happinessTimerEl.className = "text-warning";
      }
    }
    
    // Check if it's time to decay happiness
    if (timeSinceLastDecay >= HAPPINESS_DECAY_TIME) {
      applyHappinessDecay();
    }
  }

  function applyHappinessDecay() {
    if (!token || userPets.length === 0) return;
    
    const userId = getCurrentUserIdFromToken();
    const lastDecayKey = `user_${userId}_last_happiness_decay`;
    
    // Apply decay to each pet (simulate - update will happen on next load)
    console.log(`Applying happiness decay of ${HAPPINESS_DECAY_AMOUNT}% to all pets`);
    
    // Save the decay event to localStorage
    const decayData = {
      lastDecayTime: Date.now(),
      decayAmount: HAPPINESS_DECAY_AMOUNT,
      appliedToPets: userPets.map(pet => pet.pet_id || pet.id)
    };
    
    localStorage.setItem(`user_${userId}_last_decay_data`, JSON.stringify(decayData));
    
    // Update last decay time
    lastDecayTime = Date.now();
    localStorage.setItem(lastDecayKey, lastDecayTime.toString());
    
    // Show notification to user
    showWarning(`⚠️ Pet happiness decreased by ${HAPPINESS_DECAY_AMOUNT}%! Feed your pets to keep them happy.`);
    
    // Force reload pets to get updated happiness from server
    loadUserPets();
    
    // Start the timer again
    startHappinessDecayTimer();
  }

  function getCurrentUserIdFromToken() {
    // Try to extract user ID from token
    try {
      const token = localStorage.getItem("token");
      if (!token) return null;
      
      // Decode JWT token (simple base64 decode)
      const base64Url = token.split('.')[1];
      const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
      const jsonPayload = decodeURIComponent(atob(base64).split('').map(function(c) {
        return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2);
      }).join(''));
      
      const decoded = JSON.parse(jsonPayload);
      return decoded.userId || decoded.id || null;
    } catch (error) {
      console.error("Could not decode token:", error);
      return null;
    }
  }

  function stopHappinessDecayTimer() {
    if (happinessDecayInterval) {
      clearInterval(happinessDecayInterval);
      happinessDecayInterval = null;
    }
    
    if (happinessTimerEl) {
      happinessTimerEl.textContent = "Timer stopped";
      happinessTimerEl.className = "text-muted";
    }
  }

  /* =======================
     LOAD USER POINTS
  ======================= */
  function loadUserPoints() {
    if (!token) return;

    fetchMethod(
      currentUrl + "/api/player/points",
      (status, data) => {
        if (status === 200 && typeof data?.points === "number") {
          currentPointsEl.textContent = data.points;
        } else {
          console.error("Failed to load points:", status, data);
        }
      },
      "GET",
      null,
      token
    );
  }

  /* =======================
     LOAD USER PETS
  ======================= */
  function loadUserPets() {
    fetchMethod(
      currentUrl + "/api/pets/my",
      (status, data) => {
        console.log("Pets API response:", status, data);
        
        if (status === 200 && data) {
          // Handle different response formats
          if (data.has_pet !== undefined) {
            // Format 1: {has_pet: true, pets: [...]}
            userPets = data.has_pet ? (data.pets || []) : [];
          } else if (Array.isArray(data)) {
            // Format 2: Direct array
            userPets = data;
          } else if (data.pets && Array.isArray(data.pets)) {
            // Format 3: {pets: [...]}
            userPets = data.pets;
          } else {
            userPets = [];
          }
          
          console.log("Parsed pets:", userPets);
          displayPets();
          updatePetStats();
        } else {
          console.error("Failed to load pets:", status, data);
          userPets = [];
          displayPets();
        }
      },
      "GET",
      null,
      token
    );
  }

  /* =======================
     LOAD INVENTORY ITEMS - FIXED
  ======================= */
  function loadInventoryItems() {
    if (!token) {
      console.log("No token, skipping inventory load");
      inventoryItems = [];
      foodItems = [];
      xpItems = [];
      return;
    }

    console.log("Loading inventory...");
    
    fetchMethod(
      currentUrl + "/api/inventory",
      (status, data) => {
        console.log("Inventory API response:", status, data);
        
        if (status === 200 && data) {
          // Handle different response formats
          if (Array.isArray(data)) {
            inventoryItems = data;
          } else if (data.items && Array.isArray(data.items)) {
            inventoryItems = data.items;
          } else if (typeof data === 'object') {
            // Convert object to array
            inventoryItems = Object.values(data);
          } else {
            inventoryItems = [];
          }
          
          console.log("Parsed inventory items:", inventoryItems);
          
          // Filter items by type
          foodItems = inventoryItems.filter(item => {
            if (!item) return false;
            const happinessBoost = item.happiness_boost || item.happiness || 0;
            return happinessBoost > 0;
          });
          
          xpItems = inventoryItems.filter(item => {
            if (!item) return false;
            const expBoost = item.exp_boost || item.exp || 0;
            return expBoost > 0;
          });
          
          console.log("Food items:", foodItems);
          console.log("XP items:", xpItems);
          
          // Refresh pet cards to update dropdowns
          if (userPets.length > 0) {
            displayPets();
          }
          
        } else {
          console.error("Failed to load inventory:", status, data);
          inventoryItems = [];
          foodItems = [];
          xpItems = [];
        }
      },
      "GET",
      null,
      token
    );
  }

  /* =======================
     DISPLAY PETS - IMPROVED WITH HAPPINESS TIMER
  ======================= */
  function displayPets() {
    if (!petsList) return;
    
    petsList.innerHTML = "";
    
    if (userPets.length === 0) {
      petsList.innerHTML = `
        <div class="col-12">
          <div class="empty-state text-center py-5 d-block">
            <div class="display-4 mb-3">🐾</div>
            <h4>No pets yet!</h4>
            <p class="text-muted mb-4">Adopt a pet from the shop to get started.</p>
            <a href="shop.html" class="btn btn-primary">Visit Shop</a>
          </div>
        </div>
      `;
      return;
    }

    console.log("Displaying", userPets.length, "pets with inventory:", {
      totalItems: inventoryItems.length,
      foodItems: foodItems.length,
      xpItems: xpItems.length
    });

    userPets.forEach(pet => {
      const petCard = createPetCard(pet);
      petsList.appendChild(petCard);
    });
  }

  /* =======================
     CREATE PET CARD - IMPROVED WITH HAPPINESS WARNING
  ======================= */
  function createPetCard(pet) {
    const col = document.createElement("div");
    col.className = "col-md-6 col-lg-4 mb-4";
    
    const petId = pet.pet_id || pet.id;
    const petName = pet.pet_name || pet.name || "Unnamed Pet";
    const species = pet.species_name || pet.species || "Unknown";
    const level = pet.level || 1;
    const happiness = pet.happiness || 50;
    const experience = pet.exp || pet.experience || 0;
    const maxExperience = 100;
    const xpPercent = Math.min((experience / maxExperience) * 100, 100);
    const canLevelUp = experience >= maxExperience;
    
    // Use emojis only
    const petEmojis = {
      1: "🦊", 2: "🐰", 3: "🐢", 4: "🦉", 5: "🦫",
      6: "🐶", 7: "🦌", 8: "🐱", 9: "🦚", 10: "🐉"
    };
    
    const speciesId = pet.species_id || 1;
    const petEmoji = petEmojis[speciesId] || "🐾";
    
    // Check if pet needs attention (low happiness)
    const isLowHappiness = happiness < 30;
    const needsAttention = happiness < 50;
    
    // Create dropdown options for food items
    let foodOptions = '<option value="">Select food item...</option>';
    let hasFoodItems = false;
    
    foodItems.forEach(item => {
      const inventoryId = item.inventory_id || item.id;
      const itemName = item.item_name || item.name || "Unknown Item";
      const happinessBoost = item.happiness_boost || item.happiness || 0;
      const itemType = item.item_type || "";
      
      // Only include if it's a food-type item or has happiness boost
      if (happinessBoost > 0 && inventoryId) {
        foodOptions += `
          <option value="${inventoryId}" 
                  data-happiness="${happinessBoost}"
                  data-item-name="${escapeHtml(itemName)}"
                  data-item-type="${itemType}">
            ${escapeHtml(itemName)} (+❤️${happinessBoost})
          </option>
        `;
        hasFoodItems = true;
      }
    });
    
    // Create dropdown options for XP items
    let xpOptions = '<option value="">Select XP item...</option>';
    let hasXpItems = false;
    
    xpItems.forEach(item => {
      const itemId = item.item_id || item.id;
      const itemName = item.item_name || item.name || "Unknown Item";
      const expBoost = item.exp_boost || item.exp || 0;
      const itemType = item.item_type || "";
      
      // Only include if it's an XP-type item or has exp boost
      if (expBoost > 0 && itemId) {
        xpOptions += `
          <option value="${itemId}" 
                  data-xp="${expBoost}"
                  data-item-name="${escapeHtml(itemName)}"
                  data-item-type="${itemType}">
            ${escapeHtml(itemName)} (+⭐${expBoost} XP)
          </option>
        `;
        hasXpItems = true;
      }
    });

    const foodDropdownDisabled = !hasFoodItems;
    const xpDropdownDisabled = !hasXpItems;

    col.innerHTML = `
      <div class="card pet-card h-100 ${isLowHappiness ? 'border-danger' : needsAttention ? 'border-warning' : ''}">
        <div class="card-body">
          <!-- Pet Header with Attention Badge -->
          <div class="d-flex justify-content-between align-items-start mb-3">
            <div>
              <h5 class="card-title mb-1">${petEmoji} ${escapeHtml(petName)}</h5>
              <div class="d-flex align-items-center gap-2 flex-wrap">
                <span class="badge bg-primary">Level ${level}</span>
                <span class="badge ${happiness >= 70 ? 'bg-success' : happiness >= 40 ? 'bg-warning' : 'bg-danger'}">❤️ ${happiness}%</span>
                <span class="badge bg-info">⭐ ${experience}/${maxExperience}</span>
                ${isLowHappiness ? '<span class="badge bg-danger">⚠️ Needs Food!</span>' : ''}
                ${needsAttention && !isLowHappiness ? '<span class="badge bg-warning">Feeding Soon</span>' : ''}
              </div>
            </div>
            <span class="badge bg-secondary">${species}</span>
          </div>

          <!-- Pet Emoji Display -->
          <div class="text-center mb-3">
            <div class="pet-image-container d-flex align-items-center justify-content-center" style="height: 150px; background: #f8f9fa; border-radius: 8px;">
              <div class="display-1">${petEmoji}</div>
            </div>
            ${isLowHappiness ? '<div class="text-danger small mt-2">⚠️ Pet is unhappy! Feed immediately.</div>' : ''}
          </div>

          <!-- Progress Bars -->
          <div class="mb-4">
            <div class="d-flex justify-content-between mb-1">
              <small>Happiness</small>
              <small>${happiness}%</small>
            </div>
            <div class="progress mb-3" style="height: 10px;">
              <div class="progress-bar ${happiness >= 70 ? 'bg-success' : happiness >= 40 ? 'bg-warning' : 'bg-danger'}" style="width: ${happiness}%"></div>
            </div>
            
            <div class="d-flex justify-content-between mb-1">
              <small>Experience (XP)</small>
              <small>${experience}/${maxExperience}</small>
            </div>
            <div class="progress mb-3" style="height: 10px;">
              <div class="progress-bar bg-info" style="width: ${xpPercent}%"></div>
            </div>
          </div>

          <!-- ACTIONS: FEED AND LEVEL UP -->
          <div class="row g-3">
            <!-- Feed Section -->
            <div class="col-12 col-md-6">
              <div class="card action-card ${isLowHappiness ? 'border-danger bg-danger bg-opacity-10' : 'bg-light'}">
                <div class="card-body">
                  <h6 class="card-subtitle mb-2 ${isLowHappiness ? 'text-danger' : 'text-success'}">
                    ${isLowHappiness ? '⚠️' : '🍖'} ${isLowHappiness ? 'URGENT: Feed Pet!' : 'Feed Pet'}
                  </h6>
                  <p class="small text-muted mb-2">${isLowHappiness ? 'Happiness very low!' : 'Use food to increase happiness'}</p>
                  
                  <div class="mb-2">
                    <select class="form-select form-select-sm food-select" 
                            data-pet-id="${petId}"
                            ${foodDropdownDisabled ? 'disabled' : ''}>
                      ${foodOptions}
                    </select>
                    ${!hasFoodItems ? 
                      '<small class="text-danger d-block mt-1">No food items in inventory</small>' : ''}
                  </div>
                  
                  <div class="d-grid">
                    <button class="btn btn-sm ${isLowHappiness ? 'btn-danger' : 'btn-success'} feed-btn" 
                            data-pet-id="${petId}" 
                            data-action="feed"
                            ${foodDropdownDisabled ? 'disabled' : ''}>
                      ${isLowHappiness ? '⚠️ FEED NOW!' : 'Feed (+❤️)'}
                    </button>
                  </div>
                </div>
              </div>
            </div>
            
            <!-- Level Up Section -->
            <div class="col-12 col-md-6">
              <div class="card action-card bg-info bg-opacity-10">
                <div class="card-body">
                  <h6 class="card-subtitle mb-2 text-primary">⭐ Level Up</h6>
                  <p class="small text-muted mb-2">Use XP items to gain experience</p>
                  
                  <div class="mb-2">
                    <select class="form-select form-select-sm xp-select" 
                            data-pet-id="${petId}"
                            ${xpDropdownDisabled ? 'disabled' : ''}>
                      ${xpOptions}
                    </select>
                    ${!hasXpItems ? 
                      '<small class="text-danger d-block mt-1">No XP items in inventory</small>' : ''}
                  </div>
                  
                  <div class="d-grid mb-2">
                    <button class="btn btn-sm btn-primary levelup-btn" 
                            data-pet-id="${petId}" 
                            data-action="levelup"
                            ${xpDropdownDisabled ? 'disabled' : ''}>
                      Use XP Item (+⭐)
                    </button>
                  </div>
                  
                  <!-- Level Up Pet Button -->
                  <div class="d-grid">
                    <button class="btn btn-sm btn-warning level-up-pet-btn" 
                            data-pet-id="${petId}"
                            ${canLevelUp ? '' : 'disabled'}>
                      ${canLevelUp ? `🔥 Level Up to ${level + 1}!` : `Need ${maxExperience - experience} more XP`}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
          
          <!-- Happiness Timer Info -->
          <div class="mt-3 small text-muted">
            ⏰ Happiness decreases by ${HAPPINESS_DECAY_AMOUNT}% every 5 minutes
          </div>
          
          <!-- Rename Button -->
          <div class="d-grid mt-2">
            <button class="btn btn-outline-secondary btn-sm rename-btn" 
                    data-pet-id="${petId}" 
                    data-pet-name="${escapeHtml(petName)}">
              ✏️ Rename
            </button>
          </div>
        </div>
      </div>
    `;

    // Add event listeners
    const feedSelect = col.querySelector('.food-select');
    const xpSelect = col.querySelector('.xp-select');
    const feedBtn = col.querySelector('.feed-btn');
    const levelupBtn = col.querySelector('.levelup-btn');
    const levelUpPetBtn = col.querySelector('.level-up-pet-btn');
    const renameBtn = col.querySelector('.rename-btn');

    if (feedSelect && feedBtn) {
      feedSelect.addEventListener('change', function() {
        feedBtn.disabled = !this.value;
      });
    }

    if (xpSelect && levelupBtn) {
      xpSelect.addEventListener('change', function() {
        levelupBtn.disabled = !this.value;
      });
    }

    if (feedBtn) {
      feedBtn.addEventListener('click', function() {
        const petId = this.dataset.petId;
        const inventoryId = feedSelect?.value;
        
        if (!inventoryId) {
          showWarning("Please select a food item first.");
          return;
        }
        
        const selectedOption = feedSelect?.options[feedSelect.selectedIndex];
        const happinessBoost = selectedOption?.dataset.happiness || 10;
        const itemName = selectedOption?.dataset.itemName || "Food";
        
        useItemOnPet(petId, inventoryId, 'feed', {
          happiness_boost: parseInt(happinessBoost),
          item_name: itemName
        });
      });
    }

    if (levelupBtn) {
      levelupBtn.addEventListener('click', function() {
        const petId = this.dataset.petId;
        const itemId = xpSelect?.value;
        
        if (!itemId) {
          showWarning("Please select an XP item first.");
          return;
        }
        
        const selectedOption = xpSelect?.options[xpSelect.selectedIndex];
        const xpBoost = selectedOption?.dataset.xp || 20;
        const itemName = selectedOption?.dataset.itemName || "XP Item";
        
        useItemOnPet(petId, itemId, 'levelup', {
          exp_boost: parseInt(xpBoost),
          item_name: itemName
        });
      });
    }

    if (levelUpPetBtn) {
      levelUpPetBtn.addEventListener('click', function() {
        const petId = this.dataset.petId;
        const pet = userPets.find(p => (p.pet_id || p.id) == petId);
        
        if (!pet) return;
        
        const currentLevel = pet.level || 1;
        const experience = pet.exp || pet.experience || 0;
        
        if (experience >= 100) {
          levelUpPet(petId, currentLevel);
        }
      });
    }

    if (renameBtn) {
      renameBtn.addEventListener('click', function() {
        const petId = this.dataset.petId;
        const currentName = this.dataset.petName;
        openRenameModal(petId, currentName);
      });
    }

    return col;
  }

  /* =======================
     USE ITEM ON PET - WITH ERROR HANDLING
  ======================= */
  function useItemOnPet(petId, id, action, itemData) {
    if (!token) {
      showWarning("Please login to use items.");
      return;
    }

    const confirmMessage = action === 'feed' 
      ? `Use "${itemData.item_name}" to increase happiness by ${itemData.happiness_boost}?`
      : `Use "${itemData.item_name}" to gain ${itemData.exp_boost} XP?`;

    if (!confirm(confirmMessage)) {
      return;
    }

    console.log(`Using ${action} on pet ${petId}:`, { id, itemData });

    if (action === 'feed') {
      useFoodItem(petId, id, itemData);
    } else if (action === 'levelup') {
      useXpItem(petId, id, itemData);
    }
  }

  function useFoodItem(petId, inventoryId, itemData) {
    console.log("Feeding pet:", { petId, inventoryId, itemData });
    
    fetchMethod(
      currentUrl + "/api/inventory/use",
      (status, response) => {
        console.log("Food item use response:", status, response);
        
        if (status === 200 || status === 201) {
          showSuccess(`✅ ${itemData.item_name} fed to pet! Happiness increased by ${itemData.happiness_boost}.`);
          
          // Update last fed time in localStorage
          const userId = getCurrentUserIdFromToken();
          if (userId) {
            localStorage.setItem(`user_${userId}_pet_${petId}_last_fed`, Date.now().toString());
          }
          
          // Reset happiness decay timer (pet just got fed)
          resetHappinessDecayForPet(petId);
          
          // Reload everything
          setTimeout(() => {
            loadUserPets();
            loadInventoryItems();
          }, 1000);
          
        } else {
          showWarning(response?.message || "Failed to feed pet. Please try again.");
        }
      },
      "POST",
      {
        pet_id: petId,
        inventory_id: inventoryId
      },
      token
    );
  }

  function resetHappinessDecayForPet(petId) {
    const userId = getCurrentUserIdFromToken();
    if (!userId) return;
    
    // Reset decay timer for this specific pet
    localStorage.setItem(`user_${userId}_pet_${petId}_last_fed`, Date.now().toString());
    
    // Also reset the global decay timer to give extra time
    localStorage.setItem(`user_${userId}_last_happiness_decay`, Date.now().toString());
    lastDecayTime = Date.now();
    
    console.log(`Reset happiness decay timer for pet ${petId}`);
  }

  function useXpItem(petId, itemId, itemData) {
    const amount = itemData.exp_boost || 0;
    
    if (amount <= 0 || isNaN(amount)) {
      showWarning("Invalid XP amount. Please try again.");
      return;
    }

    console.log("Using XP item:", { petId, itemId, amount, itemData });
    
    fetchMethod(
      currentUrl + `/api/pets/${petId}/add-exp`,
      (status, response) => {
        console.log(`Add EXP response:`, status, response);
        
        if (status === 200 || status === 201) {
          showSuccess(`✅ ${itemData.item_name} used! Gained ${amount} XP.`);
          
          // Reload everything
          setTimeout(() => {
            loadUserPets();
            loadInventoryItems();
            loadUserPoints();
          }, 1000);
          
        } else {
          showWarning(response?.message || "Failed to use item. Please try again.");
        }
      },
      "POST",
      {
        amount: amount,
        item_id: itemId
      },
      token
    );
  }

  /* =======================
     LEVEL UP PET
  ======================= */
  function levelUpPet(petId, currentLevel) {
    if (!confirm(`Level up your pet from level ${currentLevel} to level ${currentLevel + 1}?`)) {
      return;
    }

    fetchMethod(
      currentUrl + `/api/pets/upgrade/${petId}`,
      (status, response) => {
        if (status === 200 || status === 201) {
          const newLevel = response?.level || currentLevel + 1;
          showSuccess(`🎉 Pet leveled up to level ${newLevel}!`);
          
          // Reload pets to get updated data
          setTimeout(() => {
            loadUserPets();
            loadUserPoints();
          }, 500);
          
        } else if (status === 400) {
          showWarning(response?.message || "Not enough XP to level up.");
        } else {
          showWarning("Failed to level up pet. Please try again.");
        }
      },
      "POST",
      null,
      token
    );
  }

  /* =======================
     RENAME PET MODAL
  ======================= */
  let currentRenamePetId = null;

  function openRenameModal(petId, currentName) {
    console.log("Opening rename modal for pet:", petId, currentName);
    
    const renamePetId = document.getElementById("renamePetId");
    const newPetName = document.getElementById("newPetName");
    
    if (!renamePetId || !newPetName) {
      console.error("Rename modal elements not found");
      return;
    }
    
    currentRenamePetId = petId;
    renamePetId.value = petId;
    newPetName.value = currentName;
    
    // Set up the save button handler
    const saveBtn = document.getElementById("saveRenameBtn");
    if (saveBtn) {
      // Remove any existing click handlers
      saveBtn.replaceWith(saveBtn.cloneNode(true));
      
      // Get the new button and add click handler
      const newSaveBtn = document.getElementById("saveRenameBtn");
      newSaveBtn.addEventListener("click", function() {
        savePetName();
      });
    }
    
    // Show the modal
    const renameModal = new bootstrap.Modal(document.getElementById("renameModal"));
    renameModal.show();
  }

  function savePetName() {
    if (!currentRenamePetId) {
      console.error("No pet ID set for renaming");
      return;
    }
    
    const newNameInput = document.getElementById("newPetName");
    if (!newNameInput) return;
    
    const newName = newNameInput.value.trim();
    
    if (!newName) {
      showWarning("Please enter a name for your pet.");
      return;
    }
    
    if (newName.length > 20) {
      showWarning("Pet name must be 20 characters or less.");
      return;
    }

    console.log("Renaming pet", currentRenamePetId, "to", newName);

    fetchMethod(
      currentUrl + `/api/pets/${currentRenamePetId}/rename`,
      (status, response) => {
        console.log("Rename response:", status, response);
        
        if (status === 200 || status === 201) {
          showSuccess(`✅ Pet renamed to "${newName}"!`);
          
          // Hide the modal
          const modal = bootstrap.Modal.getInstance(document.getElementById("renameModal"));
          if (modal) {
            modal.hide();
          }
          
          // Clear the stored pet ID
          currentRenamePetId = null;
          
          // Reload pets to show the new name
          setTimeout(() => {
            loadUserPets();
          }, 500);
          
        } else {
          showWarning(response?.message || "Failed to rename pet. Please try again.");
        }
      },
      "PUT",
      {
        pet_name: newName
      },
      token
    );
  }

  /* =======================
     UPDATE PET STATISTICS
  ======================= */
  function updatePetStats() {
    if (userPets.length === 0) {
      if (totalPetsEl) totalPetsEl.textContent = "0";
      if (averageLevelEl) averageLevelEl.textContent = "0";
      if (averageHappinessEl) averageHappinessEl.textContent = "0%";
      if (totalExpEl) totalExpEl.textContent = "0";
      if (petsCountEl) petsCountEl.textContent = "0 pets";
      return;
    }

    const totalPets = userPets.length;
    const totalLevel = userPets.reduce((sum, pet) => sum + (pet.level || 1), 0);
    const totalHappiness = userPets.reduce((sum, pet) => sum + (pet.happiness || 0), 0);
    const totalExperience = userPets.reduce((sum, pet) => sum + (pet.exp || pet.experience || 0), 0);
    
    if (totalPetsEl) totalPetsEl.textContent = totalPets;
    if (averageLevelEl) averageLevelEl.textContent = (totalLevel / totalPets).toFixed(1);
    if (averageHappinessEl) averageHappinessEl.textContent = Math.round(totalHappiness / totalPets) + "%";
    if (totalExpEl) totalExpEl.textContent = totalExperience;
    if (petsCountEl) petsCountEl.textContent = `${totalPets} pet${totalPets !== 1 ? 's' : ''}`;
  }

  /* =======================
     HELPER FUNCTIONS
  ======================= */
  function showWarning(msg) {
    console.warn("Warning:", msg);
    if (warningText) warningText.textContent = msg;
    if (warningCard) warningCard.classList.remove("d-none");
    setTimeout(hideWarning, 5000);
  }

  function hideWarning() {
    if (warningCard) warningCard.classList.add("d-none");
  }

  function showSuccess(msg) {
    console.log("Success:", msg);
    if (successText) successText.textContent = msg;
    if (successCard) successCard.classList.remove("d-none");
    setTimeout(hideSuccess, 5000);
  }

  function hideSuccess() {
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

  /* =======================
     CLEANUP ON UNLOAD
  ======================= */
  window.addEventListener('beforeunload', () => {
    stopHappinessDecayTimer();
  });

  // Stop timer if user logs out
  if (token) {
    // Monitor token changes (simplified)
    const originalToken = token;
    setInterval(() => {
      const currentToken = localStorage.getItem("token");
      if (!currentToken || currentToken !== originalToken) {
        stopHappinessDecayTimer();
      }
    }, 1000);
  }
});