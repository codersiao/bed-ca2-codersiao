document.addEventListener("DOMContentLoaded", () => {
  let token = localStorage.getItem("token");
  const currentUrl = window.location.origin;
  let currentUserId = null;
  let currentUserRole = null;

  let cooldownInterval = null; 
  
  // Load user-specific data
  function getUserStorageKey(key) {
    return currentUserId ? `user_${currentUserId}_${key}` : key;
  }
  
  function getUserCompletedChallenges() {
    if (!currentUserId) return new Set();
    const stored = localStorage.getItem(getUserStorageKey("completedChallengeIds"));
    return new Set(JSON.parse(stored || "[]"));
  }
  
  function saveUserCompletedChallenges(challengeIds) {
    if (!currentUserId) return;
    localStorage.setItem(
      getUserStorageKey("completedChallengeIds"),
      JSON.stringify(Array.from(challengeIds))
    );
  }
  
  function getUserCooldown(challengeId) {
    if (!currentUserId) return null;
    return localStorage.getItem(getUserStorageKey(`challenge_${challengeId}_cooldown`));
  }
  
  function saveUserCooldown(challengeId, data) {
    if (!currentUserId) return;
    localStorage.setItem(getUserStorageKey(`challenge_${challengeId}_cooldown`), data);
  }
  
  function removeUserCooldown(challengeId) {
    if (!currentUserId) return;
    localStorage.removeItem(getUserStorageKey(`challenge_${challengeId}_cooldown`));
  }
  
  function clearUserData() {
    if (!currentUserId) return;
    
    // Clear all user-specific keys
    const keysToRemove = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key.startsWith(`user_${currentUserId}_`)) {
        keysToRemove.push(key);
      }
    }
    
    keysToRemove.forEach(key => localStorage.removeItem(key));
  }
  
  // Initialize
  let completedChallengeIds = new Set();
  
  // DOM Elements
  const createChallengeForm = document.getElementById("createChallengeForm");
  const challengeList = document.getElementById("challengeList");
  const emptyState = document.getElementById("emptyState");
  const userPointsEl = document.getElementById("userPoints");
  const authStatus = document.getElementById("authStatus");
  const creatorSection = document.getElementById("creatorSection");
  const completedSection = document.getElementById("completedSection");
  const completedList = document.getElementById("completedList");
  const completedEmptyState = document.getElementById("completedEmptyState");
  const completedSeparator = document.getElementById("completedSeparator");

  updateAuthUI();

  // Helper functions
  function addToCompletedChallenges(challengeId) {
    completedChallengeIds.add(challengeId);
    saveUserCompletedChallenges(completedChallengeIds);
  }

  function removeFromCompletedChallenges(challengeId) {
    completedChallengeIds.delete(challengeId);
    saveUserCompletedChallenges(completedChallengeIds);
  }

  function checkCooldown(challengeId) {
    const cooldownData = getUserCooldown(challengeId);
    
    if (!cooldownData) {
      if (completedChallengeIds.has(challengeId)) {
        removeFromCompletedChallenges(challengeId);
      }
      return null;
    }
    
    try {
      const { completedAt, cooldown } = JSON.parse(cooldownData);
      const now = Date.now();
      const timePassed = now - completedAt;
      
      if (timePassed < cooldown) {
        const timeLeft = Math.ceil((cooldown - timePassed) / 1000);
        const minutesLeft = Math.floor(timeLeft / 60);
        const secondsLeft = timeLeft % 60;
        
        return {
          isOnCooldown: true,
          minutesLeft,
          secondsLeft,
          timeLeft
        };
      }
      
      removeUserCooldown(challengeId);
      removeFromCompletedChallenges(challengeId);
      return null;
    } catch (e) {
      removeUserCooldown(challengeId);
      removeFromCompletedChallenges(challengeId);
      return null;
    }
  }

  if (createChallengeForm) {
    createChallengeForm.addEventListener("submit", (e) => {
      e.preventDefault();
      createChallenge();
    });
  }

  // Start cooldown updater
  function startCooldownUpdater() {
    if (cooldownInterval) clearInterval(cooldownInterval);
    
    cooldownInterval = setInterval(() => {
      if (token && currentUserId) {
        updateCooldownBadges();
      }
    }, 1000);
  }

  function updateCooldownBadges() {
    const cooldownBadges = document.querySelectorAll('.cooldown-badge');
    let needsRefresh = false;
    
    cooldownBadges.forEach(badge => {
      const challengeId = badge.dataset.challengeId;
      if (challengeId) {
        const cooldownInfo = checkCooldown(parseInt(challengeId));
        if (cooldownInfo && cooldownInfo.isOnCooldown) {
          badge.textContent = `⏳ ${cooldownInfo.minutesLeft}m ${cooldownInfo.secondsLeft}s`;
        } else {
          removeFromCompletedChallenges(parseInt(challengeId));
          badge.remove();
          needsRefresh = true;
        }
      }
    });
    
    if (needsRefresh) {
      setTimeout(() => {
        loadChallenges();
        updateCooldownBadges();
      }, 1000);
    }
  }

  function updateAuthUI() {
    if (token) {
      authStatus.innerText = "Logged in";
      authStatus.className = "text-success";
      creatorSection.classList.remove("d-none");
      
      fetchMethod(
        currentUrl + "/api/player/me",
        (status, data) => {
          if (status === 200) {
            const previousUserId = currentUserId;
            currentUserId = data.id || data.user_id;
            currentUserRole = data.role || 'user';
            
            if (previousUserId && previousUserId !== currentUserId) {
              clearUserData();
            }
            
            completedChallengeIds = getUserCompletedChallenges();
            
            loadUserPoints();
            loadChallenges();
            loadCompletedChallenges();
            startCooldownUpdater();
          }
        },
        "GET",
        null,
        token
      );
    } else {
      authStatus.innerText = "Not logged in";
      authStatus.className = "text-danger";
      creatorSection.classList.add("d-none");
      completedSection.classList.add("d-none");
      completedSeparator.classList.add("d-none");
      completedChallengeIds.clear();
      
      if (cooldownInterval) {
        clearInterval(cooldownInterval);
        cooldownInterval = null;
      }
      
      loadChallenges();
    }
  }

  function loadUserPoints() {
    if (!token) return;
    
    fetchMethod(
      currentUrl + "/api/player/points", 
      (status, data) => {
        if (status === 200) {
          userPointsEl.innerText = currentUserRole === "admin" ? "∞ (Admin)" : data.points || 0;
        }
      }, 
      "GET", 
      null, 
      token
    );
  }

  function loadChallenges() {
    challengeList.innerHTML = "";
    emptyState.classList.add("d-none");

    fetchMethod(
      currentUrl + "/api/challenges",
      (status, data) => {
        if (status === 200 && data.length) {
          data.forEach(renderChallenge);
        } else {
          emptyState.classList.remove("d-none");
        }
      },
      "GET"
    );
  }

function renderChallenge(ch) {
  const col = document.createElement("div");
  col.className = "col-md-4 mb-3";
  
  const isOwner = currentUserId && ch.creator_id && ch.creator_id == currentUserId;
  const isAdmin = currentUserRole === "admin";
  const avgRating = ch.average_rating || 0;
  const totalReviews = ch.total_reviews || 0;
  
  const isCompleted = completedChallengeIds.has(ch.challenge_id);
  const cooldownInfo = checkCooldown(ch.challenge_id);
  const isOnCooldown = cooldownInfo?.isOnCooldown;
  
  // Assuming you have a way to get current pet level
  // For now, we'll just show base points
  const basePoints = ch.points;
  
  col.innerHTML = `
    <div class="card h-100 shadow-sm ${isOwner ? "border-primary" : ""} ${isCompleted ? "border-success" : ""}">
      <div class="card-body">
        ${isOwner ? `<span class="badge bg-primary mb-2">Your Challenge</span>` : ""}
        ${isCompleted ? `<span class="badge bg-success mb-2">✅ Completed</span>` : ""}
        ${isOnCooldown ? `<span class="badge bg-warning mb-2 cooldown-badge" data-challenge-id="${ch.challenge_id}">⏳ ${cooldownInfo.minutesLeft}m ${cooldownInfo.secondsLeft}s</span>` : ""}
        
        <h6>${escapeHtml(ch.description)}</h6>
        <small class="text-muted">By: ${escapeHtml(ch.creator_name)}</small>
        
        <!-- SHOW BASE POINTS + POTENTIAL BONUS -->
        <div class="mb-2">
          <div class="badge bg-success">${basePoints} base pts</div>
          <small class="text-muted ms-1">+ pet bonus</small>
        </div>
        
        ${avgRating > 0 ? `
          <div class="mb-2">
            <small class="text-warning">
              ${'★'.repeat(Math.round(avgRating))}${'☆'.repeat(5-Math.round(avgRating))}
              <span class="text-muted">(${parseFloat(avgRating).toFixed(1)}/5 • ${totalReviews} reviews)</span>
            </small>
          </div>
        ` : `<small class="text-muted">No reviews yet</small>`}
        
        <div class="mt-3">
          ${token && !isCompleted && !isOnCooldown ? 
            `<button class="btn btn-primary w-100 mb-2">Complete</button>` : 
            token && isCompleted ?
            `<button class="btn btn-secondary w-100 mb-2" disabled>✓ Completed</button>` :
            token && isOnCooldown ?
            `<button class="btn btn-warning w-100 mb-2" disabled>⏳ Cooldown</button>` :
            ""}
          ${isOwner ? `<button class="btn btn-outline-warning btn-sm w-100 mb-2">Edit</button>` : ""}
          ${isAdmin ? `<button class="btn btn-danger btn-sm w-100 mb-2">Delete (Admin)</button>` : ""}
          ${isOwner && !isAdmin ? `<button class="btn btn-outline-danger btn-sm w-100">Delete</button>` : ""}
        </div>
      </div>
    </div>
  `;
    
    if (!isCompleted && !isOnCooldown) {
      const completeBtn = col.querySelector(".btn-primary");
      if (completeBtn) {
        completeBtn.onclick = () => completeChallenge(ch.challenge_id, ch.description, ch.points);
      }
    }
    
    const editBtn = col.querySelector(".btn-outline-warning");
    if (editBtn) {
      editBtn.onclick = () => editChallenge(ch.challenge_id, ch.description, ch.points);
    }
    
    const deleteAdminBtn = col.querySelector(".btn-danger");
    if (deleteAdminBtn) {
      deleteAdminBtn.onclick = () => deleteChallengeAsAdmin(ch.challenge_id);
    }
    
    const deleteBtn = col.querySelector(".btn-outline-danger");
    if (deleteBtn) {
      deleteBtn.onclick = () => deleteChallenge(ch.challenge_id);
    }
    
    challengeList.appendChild(col);
  }

  function completeChallenge(id, desc, pts) {
  if (!confirm(`Complete "${desc}" for ${pts} points?`)) return;
  
  fetchMethod(
    currentUrl + "/api/completions",
    (status, data) => {      
      if (status === 201) {
        // Get values from server response
        const pointsEarned = data.points_earned || pts;
        const basePoints = data.base_points || pts;
        const multiplier = parseFloat(data.multiplier) || 1.0;
        const bonusPoints = data.bonus_points || (pointsEarned - basePoints);
        
        if (multiplier > 1.0) {
          // OPTION 1: Show total + bonus breakdown
          alert(`✅ Completed with ${multiplier.toFixed(2)}x multiplier!\n+${pointsEarned} total points\n(Base: ${basePoints} pts + Bonus: ${bonusPoints} pts)`);
          
          // OPTION 2: Show with emoji
          // alert(`🎉 Completed with ${multiplier.toFixed(2)}x pet multiplier!\n💰 +${pointsEarned} pts total (${basePoints} base + ${bonusPoints} bonus)`);
          
          // OPTION 3: Simple version
          // alert(`✅ ${multiplier.toFixed(2)}x Multiplier! +${pointsEarned} pts (${bonusPoints} bonus)`);
        } else {
          alert(`✅ Completed! +${pointsEarned} pts`);
        }
        
        addToCompletedChallenges(id);
        
        const now = Date.now();
        const completionData = {
          challengeId: id,
          completedAt: now,
          cooldown: 5 * 60 * 1000
        };
        saveUserCooldown(id, JSON.stringify(completionData));
        
        loadUserPoints();
        loadCompletedChallenges();
        loadChallenges();
      } else if (status === 400) {
        alert("Bad request");
      } else if (status === 401) {
        alert("Please login again");
        handleUnauthorized();
      } else if (status === 409) {
        alert("Already completed today");
      } else if (status === 429) {
        const serverCooldownRemaining = data.retry_after || 5 * 60 * 1000;
        
        const existingCooldown = getUserCooldown(id);
        let completedAt = Date.now() - (5 * 60 * 1000 - serverCooldownRemaining);
        
        if (existingCooldown) {
          try {
            const parsed = JSON.parse(existingCooldown);
            completedAt = parsed.completedAt;
          } catch (e) {
            // Use calculated time
          }
        }
        
        const completionData = {
          challengeId: id,
          completedAt: completedAt,
          cooldown: 5 * 60 * 1000
        };
        saveUserCooldown(id, JSON.stringify(completionData));
        
        addToCompletedChallenges(id);
        
        alert(`⏳ Please wait ${Math.ceil(serverCooldownRemaining / 1000 / 60)} minutes`);
        loadChallenges();
      } else {
        alert("Failed to complete challenge");
      }
    },
    "POST",
    { challenge_id: id, details: `Completed: ${desc}` },
    token
  );
}

  function editChallenge(id, currentDesc, currentPoints) {
    const newDesc = prompt("Edit description:", currentDesc);
    const newPoints = prompt("Edit points:", currentPoints);
    
    if (newDesc && newPoints) {
      fetchMethod(
        currentUrl + `/api/challenges/${id}`,
        (status, data) => {
          if (status === 200) {
            alert("✅ Challenge updated");
            loadChallenges();
            updateChallengeDescriptionInCompletions(id, newDesc, newPoints);
          } else if (status === 401) {
            alert("Not authorized");
          } else {
            alert("Failed to update");
          }
        },
        "PUT",
        { description: newDesc, points: newPoints },
        token
      );
    }
  }

  function deleteChallenge(id) {
    if (!confirm("Are you sure you want to delete your challenge?")) return;

    fetchMethod(
      currentUrl + `/api/challenges/${id}`,
      (status, data) => {
        if (status === 200 || status === 204) {
          alert("✅ Challenge deleted!");
          removeFromCompletedChallenges(id);
          removeUserCooldown(id);
          loadChallenges();
          removeCompletedChallengesForChallenge(id);
        } else if (status === 401) {
          alert("Not authorized");
        } else if (status === 403) {
          alert("You don't own this challenge");
        } else if (status === 404) {
          alert("Challenge not found");
        } else {
          alert("Delete failed");
        }
      },
      "DELETE",
      null,
      token
    );
  }

  function deleteChallengeAsAdmin(id) {
    if (!confirm("Delete as admin?")) return;

    fetchMethod(
      currentUrl + `/api/challenges/admin/${id}`,
      (status, data) => {
        if (status === 200 || status === 204) {
          alert("✅ Deleted by admin");
          removeFromCompletedChallenges(id);
          removeUserCooldown(id);
          loadChallenges();
          removeCompletedChallengesForChallenge(id);
        } else if (status === 401) {
          alert("Admin access required");
        } else {
          alert("Admin delete failed");
        }
      },
      "DELETE",
      null,
      token
    );
  }

  function loadCompletedChallenges() {
    if (!token) return;
    
    completedSection.classList.remove("d-none");
    completedSeparator.classList.remove("d-none");
    completedList.innerHTML = "";
    completedEmptyState.classList.add("d-none");

    fetchMethod(
      currentUrl + "/api/completions/my",
      (status, data) => {
        if (status === 200 && data.length) {
          data.forEach(renderCompleted);
        } else {
          completedEmptyState.classList.remove("d-none");
          completedSeparator.classList.add("d-none");
        }
      },
      "GET",
      null,
      token
    );
  }
  
  function renderCompleted(c) {
    const col = document.createElement("div");
    col.className = "col-md-6 mb-3";
    col.id = `completion-${c.completion_id || c.id}`;
    
    const reviewText = c.review_text || c.comment || "";
    const rating = c.rating || 0;
    const challengeDesc = c.challenge_description || c.details || "Completed Challenge";
    const completionId = c.completion_id || c.id;
    const reviewId = c.review_id;
    
    col.innerHTML = `
      <div class="card" data-challenge-id="${c.challenge_id}">
        <div class="card-body">
          <h6 class="challenge-title">${escapeHtml(challengeDesc)}</h6>
          <div class="badge bg-success mb-2 points-badge">${c.points} pts earned</div>
          <div class="badge bg-warning">Completed</div>
          
          ${reviewText ? `
            <div class="alert alert-info mt-3" id="review-${completionId}">
              <div class="d-flex justify-content-between align-items-start">
                <div>
                  <strong>Your Review:</strong>
                  <p class="mb-1 mt-2 review-text">${escapeHtml(reviewText)}</p>
                  <small class="review-rating">Rating: ${'★'.repeat(rating)}${'☆'.repeat(5-rating)} (${rating}/5)</small>
                </div>
                <div class="btn-group">
                  <button class="btn btn-sm btn-outline-primary edit-review-btn" 
                          data-completion="${completionId}"
                          data-review="${reviewId}">
                    <i class="bi bi-pencil"></i> Edit
                  </button>
                  <button class="btn btn-sm btn-outline-danger delete-review-btn" 
                          data-completion="${completionId}"
                          data-review="${reviewId}">
                    <i class="bi bi-trash"></i> Delete
                  </button>
                </div>
              </div>
            </div>
          ` : `
            <div class="mt-3">
              <textarea class="form-control mb-2 review-text-input" rows="3" placeholder="Share your experience with this challenge..."></textarea>
              <select class="form-select mb-3 review-rating-select">
                <option value="">Select rating (1-5)</option>
                <option value="1">1 - Poor</option>
                <option value="2">2 - Fair</option>
                <option value="3">3 - Good</option>
                <option value="4">4 - Very Good</option>
                <option value="5">5 - Excellent</option>
              </select>
              <button class="btn btn-success btn-sm submit-review-btn" 
                      data-completion="${completionId}"
                      data-challenge="${c.challenge_id}">
                Submit Review
              </button>
            </div>
          `}
        </div>
      </div>
    `;
    
    const submitReviewBtn = col.querySelector(".submit-review-btn");
    if (submitReviewBtn) {
      submitReviewBtn.onclick = () => {
        const text = col.querySelector(".review-text-input").value.trim();
        const rating = col.querySelector(".review-rating-select").value;
        
        if (!text) {
          alert("Please write a review");
          return;
        }
        
        if (!rating) {
          alert("Please select a rating");
          return;
        }
        
        submitReview(completionId, text, rating, c.challenge_id);
      };
    }
    
    const editReviewBtn = col.querySelector(".edit-review-btn");
    if (editReviewBtn) {
      editReviewBtn.onclick = () => editReview(reviewId, completionId, reviewText, rating, c.challenge_id, challengeDesc, c.points);
    }
    
    const deleteReviewBtn = col.querySelector(".delete-review-btn");
    if (deleteReviewBtn) {
      deleteReviewBtn.onclick = () => deleteReview(reviewId, completionId, c.challenge_id, challengeDesc, c.points);
    }
    
    completedList.appendChild(col);
  }

  function submitReview(completionId, text, rating, challengeId) {
    fetchMethod(
      currentUrl + `/api/completions/${completionId}/review`,
      (status, data) => {
        if (status === 200 || status === 201) {
          alert("✅ Review submitted successfully!");
          loadCompletedChallenges();
          loadChallenges();
        } else if (status === 400) {
          alert("Bad request: " + (data?.message || "Invalid data"));
        } else if (status === 401) {
          alert("Please login again");
        } else if (status === 409) {
          alert("You have already reviewed this challenge");
        } else {
          alert("Failed to submit review");
        }
      },
      "POST",
      { 
        comment: text, 
        rating: parseInt(rating), 
        challenge_id: challengeId 
      },
      token
    );
  }

  function editReview(reviewId, completionId, currentText, currentRating, challengeId, challengeDesc, points) {
    const newText = prompt("Edit your review:", currentText);
    if (newText === null) return;
    
    const newRating = prompt("Edit your rating (1-5):", currentRating);
    if (newRating === null) return;
    
    if (!newText.trim()) {
      alert("Review cannot be empty");
      return;
    }
    
    if (!newRating || newRating < 1 || newRating > 5) {
      alert("Please enter a valid rating between 1-5");
      return;
    }
    
    fetchMethod(
      currentUrl + `/api/completions/review/${reviewId}`,
      (status, data) => {
        if (status === 200) {
          alert("✅ Review updated successfully!");
          loadCompletedChallenges();
          loadChallenges();
        } else if (status === 400) {
          alert("Bad request: " + (data?.message || "Invalid data"));
        } else if (status === 401) {
          alert("Please login again");
        } else if (status === 404) {
          alert("Review not found");
        } else {
          alert("Failed to update review");
        }
      },
      "PUT",
      { 
        comment: newText.trim(), 
        rating: parseInt(newRating)
      },
      token
    );
  }

  function deleteReview(reviewId, completionId, challengeId, challengeDesc, points) {
    if (!confirm("Are you sure you want to delete your review?")) return;
    
    fetchMethod(
      currentUrl + `/api/completions/review/${reviewId}`,
      (status, data) => {
        if (status === 200 || status === 204) {
          alert("✅ Review deleted successfully!");
          loadCompletedChallenges();
        } else if (status === 401) {
          alert("Please login again");
        } else if (status === 404) {
          alert("Review not found");
        } else {
          alert("Failed to delete review");
        }
      },
      "DELETE",
      null,
      token
    );
  }

  function removeCompletedChallengesForChallenge(challengeId) {
    const completionCards = document.querySelectorAll('#completedList .card');
    
    completionCards.forEach(card => {
      const challengeIdInCard = card.getAttribute('data-challenge-id');
      if (challengeIdInCard == challengeId) {
        card.closest('.col-md-6').remove();
      }
    });
    
    const completedCards = document.querySelectorAll('#completedList .col-md-6');
    if (completedCards.length === 0) {
      completedEmptyState.classList.remove("d-none");
      completedSeparator.classList.add("d-none");
    }
  }

  function updateChallengeDescriptionInCompletions(challengeId, newDescription, newPoints) {
    const completionCards = document.querySelectorAll('#completedList .card');
    
    completionCards.forEach(card => {
      const challengeIdInCard = card.getAttribute('data-challenge-id');
      if (challengeIdInCard == challengeId) {
        const titleElement = card.querySelector('.challenge-title');
        if (titleElement) {
          titleElement.textContent = newDescription;
        }
        
        const pointsBadge = card.querySelector('.points-badge');
        if (pointsBadge && pointsBadge.textContent.includes('pts earned')) {
          pointsBadge.textContent = `${newPoints} pts earned`;
        }
      }
    });
  }

  function createChallenge() {
    const desc = document.getElementById("challengeDescription").value.trim();
    const points = parseInt(document.getElementById("challengePoints").value);

    if (!desc || !points || points < 1) {
      alert("Please enter valid description and points (min 1)");
      return;
    }

    fetchMethod(
      currentUrl + "/api/challenges",
      (status, data) => {
        if (status === 201) {
          alert("✅ Challenge created!");
          document.getElementById("challengeDescription").value = "";
          document.getElementById("challengePoints").value = "";
          loadChallenges();
        } else if (status === 401) {
          alert("Please login again");
        } else {
          alert("Failed to create challenge");
        }
      },
      "POST",
      { description: desc, points: points },
      token
    );
  }

  function handleUnauthorized() {
    // Clear user data before logging out
    clearUserData();
    
    localStorage.removeItem("token");
    token = null;
    currentUserId = null;
    currentUserRole = null;
    completedChallengeIds.clear();
    
    if (cooldownInterval) {
      clearInterval(cooldownInterval);
      cooldownInterval = null;
    }
    
    updateAuthUI();
  }

  function escapeHtml(text) {
    const div = document.createElement("div");
    div.textContent = text;
    return div.innerHTML;
  }
});