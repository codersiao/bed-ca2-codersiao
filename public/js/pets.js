document.addEventListener("DOMContentLoaded", () => {
    // DOM Elements
    const petsGrid = document.getElementById("petsGrid");
    const emptyPetsState = document.getElementById("emptyPetsState");
    const loadingState = document.getElementById("loadingState");
    const warningCard = document.getElementById("warningCard");
    const warningText = document.getElementById("warningText");
    const pointsCount = document.getElementById("pointsCount");
    const currentPoints = document.getElementById("currentPoints");

    // Modal Elements
    const adoptModal = document.getElementById("adoptModal");
    const adoptPetImage = document.getElementById("adoptPetImage");
    const adoptPetName = document.getElementById("adoptPetName");
    const adoptPetSpecies = document.getElementById("adoptPetSpecies");
    const adoptPetCost = document.getElementById("adoptPetCost");
    const adoptUserPoints = document.getElementById("adoptUserPoints");
    const adoptRemainingPoints = document.getElementById("adoptRemainingPoints");
    const confirmAdoptBtn = document.getElementById("confirmAdoptBtn");

    const token = localStorage.getItem("token");
    const userId = localStorage.getItem("userId");
    const currentUrl = window.location.origin || 'http://localhost:3000';

    // State
    let selectedSpeciesId = null;
    let userPoints = 0;
    let availableSpecies = [];
    let ownedPets = [];

    // Initialize
    if (!token) {
        loadAvailablePets();
        return;
    }
    initializePage();

    // Event Listeners
    if (confirmAdoptBtn) {
        confirmAdoptBtn.addEventListener("click", confirmAdoption);
    }

    // ======================= INITIALIZE PAGE =======================
    function initializePage() {
        if (!token) {
            showWarning("Please login to adopt pets.");
            loadingState.style.display = 'none';
            return;
        }
        
        loadUserPoints()
            .then(() => loadOwnedPets())
            .then(() => loadAvailablePets())
            .catch(error => {
                loadingState.style.display = 'none';
                showWarning("Failed to load pets. Please refresh the page.");
            });
    }

    // ======================= LOAD USER POINTS =======================
    function loadUserPoints() {
        return new Promise((resolve) => {
            fetchMethod(
                currentUrl + "/api/player/points",
                (status, data) => {
                    if (status === 200 && typeof data?.points === "number") {
                        userPoints = data.points;
                        if (pointsCount) pointsCount.textContent = userPoints;
                        if (currentPoints) currentPoints.textContent = userPoints;
                    } else {
                        userPoints = 0;
                    }
                    resolve();
                },
                "GET",
                null,
                token
            );
        });
    }

    // ======================= LOAD OWNED PETS =======================
    function loadOwnedPets() {
        return new Promise((resolve) => {
            fetchMethod(
                currentUrl + "/api/pets/my",
                (status, data) => {
                    if (status === 200 && Array.isArray(data.pets)) {
                        ownedPets = data.pets;
                    } else if (status === 200 && Array.isArray(data)) {
                        ownedPets = data;
                    } else {
                        ownedPets = [];
                    }
                    resolve();
                },
                "GET",
                null,
                token
            );
        });
    }

    // ======================= LOAD AVAILABLE PETS =======================
    function loadAvailablePets() {
        hideWarning();
        
        fetchMethod(
            currentUrl + "/api/pets/species",
            (status, data) => {
                loadingState.style.display = 'none';
                
                if (status === 200 && Array.isArray(data)) {
                    availableSpecies = data;
                    
                    if (data.length === 0) {
                        emptyPetsState.classList.remove("d-none");
                        emptyPetsState.innerHTML = `
                            <div class="display-4 mb-3">😔</div>
                            <h4>No Pets Available Yet</h4>
                            <p class="text-muted">Check back soon for new pets!</p>
                        `;
                        return;
                    }
                    
                    // Show ALL pets (user can replace their current pet)
                    const availablePets = data;
                    
                    if (availablePets.length === 0) {
                        emptyPetsState.classList.remove("d-none");
                    } else {
                        emptyPetsState.classList.add("d-none");
                        
                        // Show warning if user already has a pet
                        if (ownedPets.length > 0) {
                            showWarning("⚠️ Note: Adopting a new pet will replace your current pet!");
                        }
                        
                        displayPets(availablePets);
                    }
                    
                } else {
                    showWarning("Failed to load available pets. Please try again.");
                    emptyPetsState.classList.remove("d-none");
                }
            },
            "GET",
            null,
            token
        );
    }

    // ======================= DISPLAY PETS =======================
    function displayPets(pets) {
        if (!petsGrid) return;
        
        petsGrid.innerHTML = "";
        
        pets.forEach((pet) => {
            const petId = pet.species_id || pet.id || 0;
            const petName = pet.name || pet.species_name || "Unknown Pet";
            const petCost = pet.adoption_cost || pet.cost || 100;
            const petDescription = pet.description || "A friendly companion for your wellness journey.";
            const petImage = getPetImage(pet.name || pet.species_name);
            const petType = pet.wellness_focus || pet.rarity || "Unknown";
            
            // Check if user can afford
            const canAfford = userPoints >= petCost;
            
            // Check if user already owns this species
            const ownedPet = ownedPets.find(p => {
                const pId = p.species_id || p.id;
                return pId == petId;
            });
            
            // Determine button text and style
            let buttonText = '';
            let buttonClass = '';
            let isDisabled = false;
            
            if (ownedPet) {
                buttonText = '✓ Already Owned';
                buttonClass = 'btn-secondary';
                isDisabled = true;
            } else if (!canAfford) {
                buttonText = '💰 Need More Points';
                buttonClass = 'btn-outline-secondary';
                isDisabled = true;
            } else {
                buttonText = '🐾 Adopt Now';
                buttonClass = 'btn-success';
                isDisabled = false;
            }
            
            const col = document.createElement("div");
            col.className = "col-md-6 col-lg-4";
            col.innerHTML = `
                <div class="card pet-card h-100">
                    <div class="card-img-wrapper">
                        <img src="${petImage}" class="card-img-top" alt="${escapeHtml(petName)}"
                             onerror="this.src='https://placehold.co/300x200/e3f2fd/1976d2?text=${encodeURIComponent(petName)}'">
                        ${ownedPet ? 
                            '<div class="owned-badge position-absolute top-0 end-0 m-2">' +
                            '   <span class="badge bg-success"><i class="fas fa-check me-1"></i>Owned</span>' +
                            '</div>' : 
                            ''
                        }
                    </div>
                    <div class="card-body d-flex flex-column">
                        <div class="d-flex justify-content-between align-items-start mb-2">
                            <h5 class="card-title mb-0">${escapeHtml(petName)}</h5>
                            <span class="badge bg-secondary">${petType}</span>
                        </div>
                        
                        <p class="card-text text-muted small mb-3">${escapeHtml(petDescription)}</p>
                        
                        <div class="mt-auto">
                            <div class="d-flex justify-content-between align-items-center mb-3">
                                <div>
                                    <small class="text-muted">Adoption Cost:</small>
                                    <div class="h5 mb-0 text-success">💰 ${petCost} points</div>
                                </div>
                                ${ownedPet ? 
                                    '<span class="badge bg-success"><i class="fas fa-paw me-1"></i>Your Pet</span>' : 
                                    (!canAfford ? 
                                        '<span class="badge bg-danger">Need more points</span>' : 
                                        '<span class="badge bg-info">Available</span>'
                                    )
                                }
                            </div>
                            
                            <button class="btn ${buttonClass} adopt-btn w-100"
                                    data-species-id="${petId}"
                                    data-species-name="${escapeHtml(petName)}"
                                    data-species-cost="${petCost}"
                                    data-species-image="${petImage}"
                                    data-species-type="${petType}"
                                    ${isDisabled ? 'disabled' : ''}>
                                ${buttonText}
                            </button>
                        </div>
                    </div>
                </div>
            `;
            
            // Add event listener only if not disabled
            if (!isDisabled) {
                col.querySelector(".adopt-btn").addEventListener("click", (e) => {
                    if (!e.target.disabled) {
                        openAdoptModal(
                            e.target.dataset.speciesId,
                            e.target.dataset.speciesName,
                            e.target.dataset.speciesCost,
                            e.target.dataset.speciesImage,
                            e.target.dataset.speciesType
                        );
                    }
                });
            }
            
            petsGrid.appendChild(col);
        });
    }

    // ======================= OPEN ADOPT MODAL =======================
    function openAdoptModal(speciesId, speciesName, speciesCost, speciesImage, speciesType) {
        selectedSpeciesId = speciesId;
        
        // Update modal content
        adoptPetImage.src = speciesImage;
        adoptPetImage.alt = speciesName;
        adoptPetName.textContent = speciesName;
        adoptPetSpecies.textContent = speciesType;
        adoptPetCost.textContent = `${speciesCost} points`;
        adoptUserPoints.textContent = `${userPoints} points`;
        
        // Clear previous content
        const modalBody = adoptModal.querySelector('.modal-body');
        const detailsCard = modalBody.querySelector('.card');
        
        // Remove existing dynamic content
        const existingElements = modalBody.querySelectorAll('.dynamic-content');
        existingElements.forEach(el => el.remove());
        
        // Add replacement warning if user already has a pet
        if (ownedPets.length > 0) {
            const warningHTML = `
                <div class="alert alert-warning dynamic-content">
                    <div class="d-flex align-items-center">
                        <i class="fas fa-exclamation-triangle me-2"></i>
                        <div class="small">
                            <strong>Warning:</strong> Adopting this pet will replace your current pet!
                        </div>
                    </div>
                </div>
            `;
            detailsCard.insertAdjacentHTML('afterend', warningHTML);
        }
        
        // Add name input field
        const nameInputHTML = `
            <div class="dynamic-content mb-3">
                <label for="petNameInput" class="form-label fw-bold">
                    <i class="fas fa-pencil-alt me-1"></i>Name your new pet:
                </label>
                <input type="text" 
                       class="form-control form-control-lg" 
                       id="petNameInput" 
                       placeholder="Enter a name for your pet"
                       value="${speciesName}"
                       maxlength="50"
                       required>
                <div class="form-text">
                    Give your pet a unique name! (2-50 characters)
                </div>
            </div>
        `;
        detailsCard.insertAdjacentHTML('afterend', nameInputHTML);
        
        const remaining = userPoints - speciesCost;
        adoptRemainingPoints.textContent = `${remaining} points`;
        adoptRemainingPoints.className = remaining >= 0 ? "text-success fw-bold" : "text-danger fw-bold";
        
        // Enable/disable button based on affordability
        confirmAdoptBtn.disabled = remaining < 0;
        
        // Update confirm button text
        if (ownedPets.length > 0) {
            confirmAdoptBtn.innerHTML = '🔄 Replace Pet';
        } else {
            confirmAdoptBtn.innerHTML = '🐾 Adopt Now';
        }
        
        // Show modal
        const modal = new bootstrap.Modal(adoptModal);
        modal.show();
        
        // Focus on name input
        setTimeout(() => {
            const nameInput = document.getElementById('petNameInput');
            if (nameInput) {
                nameInput.focus();
                nameInput.select();
            }
        }, 500);
    }

    // ======================= CONFIRM ADOPTION =======================
    function confirmAdoption() {
        if (!selectedSpeciesId) return;
        
        // Get species details
        const species = availableSpecies.find(s => {
            const sId = s.species_id || s.id;
            return sId == selectedSpeciesId;
        });
        
        if (!species) return;
        
        const speciesCost = species.adoption_cost || 100;
        const speciesName = species.name || "Unknown Pet";
        
        // Get pet name from input
        const petNameInput = document.getElementById('petNameInput');
        let petName = "";
        
        if (petNameInput) {
            petName = petNameInput.value.trim();
        }
        
        // Validate pet name
        if (!petName || petName.length < 2) {
            alert("Please give your pet a name (at least 2 characters)");
            if (petNameInput) {
                petNameInput.focus();
                petNameInput.classList.add('is-invalid');
            }
            return;
        }
        
        if (petName.length > 50) {
            alert("Pet name must be 50 characters or less");
            if (petNameInput) {
                petNameInput.focus();
                petNameInput.classList.add('is-invalid');
            }
            return;
        }
        
        // Final check - points
        if (userPoints < speciesCost) {
            alert(`You need ${speciesCost} points to adopt ${speciesName}. You have ${userPoints} points.`);
            bootstrap.Modal.getInstance(adoptModal).hide();
            return;
        }
        
        // Show loading
        confirmAdoptBtn.disabled = true;
        confirmAdoptBtn.innerHTML = '<span class="spinner-border spinner-border-sm" role="status"></span> Adopting...';
        
        // Send adoption request
        fetchMethod(
            currentUrl + "/api/pets/adopt",
            (status, response) => {
                confirmAdoptBtn.disabled = false;
                confirmAdoptBtn.innerHTML = ownedPets.length > 0 ? '🔄 Replace Pet' : '🐾 Adopt Now';
                
                if (status === 200 || status === 201) {
                    // Success!
                    const modal = bootstrap.Modal.getInstance(adoptModal);
                    if (modal) modal.hide();
                    
                    // Show success message
                    const message = ownedPets.length > 0 ? 
                        `🔄 Successfully replaced your pet with ${petName}!` :
                        `🎉 Successfully adopted ${petName}!`;
                    
                    showSuccessMessage(message);
                    
                    // Refresh data
                    loadUserPoints()
                        .then(() => loadOwnedPets())
                        .then(() => loadAvailablePets());
                    
                } else if (status === 400) {
                    alert(`Invalid request: ${response?.message || "Please check the pet name"}`);
                } else if (status === 403) {
                    alert(`Not enough points: ${response?.message || "Insufficient points"}`);
                    loadUserPoints();
                } else if (status === 401) {
                    alert("Session expired. Please login again.");
                    localStorage.clear();
                    window.location.href = 'login.html';
                } else {
                    alert(`Adoption failed: ${response?.message || "Please try again"}`);
                }
            },
            "POST",
            {
                species_id: parseInt(selectedSpeciesId),
                pet_name: petName
            },
            token
        );
    }

    // ======================= SHOW SUCCESS MESSAGE =======================
    function showSuccessMessage(message) {
        // Remove any existing success messages
        const existingAlerts = document.querySelectorAll('.success-alert');
        existingAlerts.forEach(alert => alert.remove());
        
        // Create new alert
        const alertDiv = document.createElement('div');
        alertDiv.className = 'alert alert-success alert-dismissible fade show success-alert position-fixed';
        alertDiv.style.cssText = `
            top: 20px;
            right: 20px;
            z-index: 1060;
            min-width: 300px;
            box-shadow: 0 5px 15px rgba(0,0,0,0.2);
            border-radius: 10px;
            border-left: 5px solid #198754;
        `;
        
        alertDiv.innerHTML = `
            <div class="d-flex align-items-center">
                <i class="fas fa-check-circle fa-2x me-3 text-success"></i>
                <div>
                    <h6 class="mb-1 fw-bold">Adoption Successful!</h6>
                    <p class="mb-0 small">${message}</p>
                </div>
            </div>
            <button type="button" class="btn-close position-absolute" style="top: 10px; right: 10px;" 
                    onclick="this.parentElement.remove()"></button>
        `;
        
        document.body.appendChild(alertDiv);
        
        // Auto-remove after 5 seconds
        setTimeout(() => {
            if (alertDiv.parentNode) {
                alertDiv.remove();
            }
        }, 5000);
    }

    // ======================= HELPER FUNCTIONS =======================
    function getPetImage(species) {
        if (!species) return "https://placehold.co/600x400/e3f2fd/1976d2?text=Pet&font=roboto";
        
        const speciesLower = species.toLowerCase();
        
        if (speciesLower.includes("fox")) return "https://placehold.co/600x400/ffcc80/ff9800?text=Fox&font=roboto";
        if (speciesLower.includes("cat")) return "https://placehold.co/600x400/ffcdd2/f44336?text=Cat&font=roboto";
        if (speciesLower.includes("dog")) return "https://placehold.co/600x400/c8e6c9/4caf50?text=Dog&font=roboto";
        if (speciesLower.includes("rabbit") || speciesLower.includes("bunny")) return "https://placehold.co/600x400/e1bee7/9c27b0?text=Rabbit&font=roboto";
        if (speciesLower.includes("hamster")) return "https://placehold.co/600x400/fff9c4/ffeb3b?text=Hamster&font=roboto";
        if (speciesLower.includes("bird")) return "https://placehold.co/600x400/bbdefb/2196f3?text=Bird&font=roboto";
        if (speciesLower.includes("fish")) return "https://placehold.co/600x400/b3e5fc/03a9f4?text=Fish&font=roboto";
        if (speciesLower.includes("turtle")) return "https://placehold.co/600x400/a5d6a7/4caf50?text=Turtle&font=roboto";
        if (speciesLower.includes("snake")) return "https://placehold.co/600x400/dcedc8/8bc34a?text=Snake&font=roboto";
        
        return "https://placehold.co/600x400/e3f2fd/1976d2?text=" + encodeURIComponent(species) + "&font=roboto";
    }

    function showWarning(msg) {
        if (!warningText || !warningCard) return;
        warningText.textContent = msg;
        warningCard.classList.remove("d-none");
    }

    function hideWarning() {
        if (!warningCard) return;
        warningCard.classList.add("d-none");
    }

    function escapeHtml(text) {
        if (!text) return '';
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
});