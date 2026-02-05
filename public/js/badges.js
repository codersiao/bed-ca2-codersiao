document.addEventListener("DOMContentLoaded", () => {
  // DOM Elements
  const badgesList = document.getElementById("badgesList");
  const emptyBadgesState = document.getElementById("emptyBadgesState");
  const noResultsState = document.getElementById("noResultsState");
  const loadingState = document.getElementById("loadingState");
  const warningCard = document.getElementById("warningCard");
  const warningText = document.getElementById("warningText");
  const refreshBadgesBtn = document.getElementById("refreshBadgesBtn");
  const searchInput = document.getElementById("searchInput");
  const categoryFilter = document.getElementById("categoryFilter");
  const statusFilter = document.getElementById("statusFilter");
  const userPointsEl = document.getElementById("userPoints");
  const badgesCount = document.getElementById("badgesCount");
  
  // Stats elements
  const totalBadgesEl = document.getElementById("totalBadges");
  const earnedBadgesEl = document.getElementById("earnedBadges");
  const progressBadgesEl = document.getElementById("progressBadges");
  const lockedBadgesEl = document.getElementById("lockedBadges");
  
  // Get token
  const token = localStorage.getItem("token");
  const currentUrl = window.currentUrl || window.location.origin;
  
  // Data
  let userPoints = 0;
  let allBadges = [];
  let userBadges = [];
  let filteredBadges = [];

  // Initialize
  if (token) {
    loadUserPoints();
    loadAllBadges();
  } else {
    showWarning("Please login to view your badges and progress. You can still browse available badges.");
    loadAllBadges();
  }

  // Event Listeners
  refreshBadgesBtn?.addEventListener("click", () => {
    if (token) {
      loadUserPoints();
      loadAllBadges();
    } else {
      loadAllBadges();
    }
  });
  
  searchInput?.addEventListener("input", filterBadges);
  categoryFilter?.addEventListener("change", filterBadges);
  statusFilter?.addEventListener("change", filterBadges);

  /* =======================
     LOAD USER POINTS
  ======================= */
  function loadUserPoints() {
    if (!token) return;

    fetchMethod(
      currentUrl + "/api/player/points",
      (status, data) => {
        if (status === 200 && data && typeof data.points === "number") {
          userPoints = data.points;
          userPointsEl.textContent = userPoints;
        } else {
          userPointsEl.textContent = "0";
        }
      },
      "GET",
      null,
      token
    );
  }

  /* =======================
     LOAD ALL BADGES
  ======================= */
  function loadAllBadges() {
    loadingState.classList.remove("d-none");
    badgesList.innerHTML = "";
    emptyBadgesState.classList.add("d-none");
    noResultsState.classList.add("d-none");
    hideWarning();

    fetchMethod(
      currentUrl + "/api/badges",
      (status, data) => {
        if (status === 200 && Array.isArray(data)) {
          allBadges = data;
          
          if (token) {
            loadUserBadges();
          } else {
            allBadges = allBadges.map(badge => ({
              ...badge,
              earned: false,
              earned_date: null,
              progress: 0,
              total_required: badge.threshold_value || badge.threshold || 1
            }));
            
            updateStats();
            filterBadges();
            loadingState.classList.add("d-none");
          }
        } else {
          showWarning("Unable to load badges. Please try again later.");
          loadingState.classList.add("d-none");
        }
      },
      "GET",
      null,
      null
    );
  }

  /* =======================
     LOAD USER BADGES
  ======================= */
  function loadUserBadges() {
    fetchMethod(
      currentUrl + "/api/badges/user/my-badges",
      (status, data) => {
        loadingState.classList.add("d-none");
        
        if (status === 200 && Array.isArray(data)) {
          userBadges = data;
          
          const earnedBadgeIds = userBadges.map(badge => badge.badge_id);
          
          allBadges = allBadges.map(badge => {
            const isEarned = earnedBadgeIds.includes(badge.badge_id);
            const userBadge = userBadges.find(ub => ub.badge_id === badge.badge_id);
            
            return {
              ...badge,
              earned: isEarned,
              earned_date: userBadge?.earned_at || null,
              threshold_value: badge.threshold_value || 1,
              points_reward: badge.points_reward || 0,
              badge_type: badge.badge_type || 'completion_count',
              progress: isEarned ? 100 : 0,
              total_required: badge.threshold_value || 1
            };
          });
          
          updateStats();
          filterBadges();
        } else if (status === 401 || status === 403) {
          localStorage.removeItem("token");
          showWarning("Session expired. Please login again.");
          resetBadges();
        } else {
          showWarning("Unable to load your badge progress.");
          resetBadges();
        }
      },
      "GET",
      null,
      token
    );
  }

  /* =======================
     UPDATE STATISTICS
  ======================= */
  function updateStats() {
    if (!allBadges || allBadges.length === 0) {
      totalBadgesEl.textContent = "0";
      earnedBadgesEl.textContent = "0";
      progressBadgesEl.textContent = "0";
      lockedBadgesEl.textContent = "0";
      return;
    }

    const total = allBadges.length;
    const earned = allBadges.filter(badge => badge.earned).length;
    const locked = total - earned;

    totalBadgesEl.textContent = total;
    earnedBadgesEl.textContent = earned;
    progressBadgesEl.textContent = "0";
    lockedBadgesEl.textContent = locked;
  }

  /* =======================
     FILTER BADGES
  ======================= */
  function filterBadges() {
    const searchTerm = searchInput?.value.toLowerCase() || '';
    const selectedCategory = categoryFilter?.value || '';
    const selectedStatus = statusFilter?.value || '';
    
    filteredBadges = allBadges.filter(badge => {
      const nameMatch = badge.name?.toLowerCase().includes(searchTerm) || 
                       badge.description?.toLowerCase().includes(searchTerm) || false;
      
      const category = getCategoryFromBadgeType(badge.badge_type);
      const categoryMatch = !selectedCategory || category === selectedCategory;
      
      const statusMatch = !selectedStatus || 
                         (selectedStatus === 'earned' && badge.earned) ||
                         (selectedStatus === 'locked' && !badge.earned);
      
      return nameMatch && categoryMatch && statusMatch;
    });

    displayBadges();
  }

  /* =======================
     DISPLAY FILTERED BADGES
  ======================= */
  function displayBadges() {
    badgesList.innerHTML = "";
    
    if (!filteredBadges || filteredBadges.length === 0) {
      emptyBadgesState.classList.add("d-none");
      noResultsState.classList.remove("d-none");
      badgesCount.textContent = "Showing 0 badges";
      return;
    }

    noResultsState.classList.add("d-none");
    emptyBadgesState.classList.add("d-none");
    badgesCount.textContent = `Showing ${filteredBadges.length} badge${filteredBadges.length !== 1 ? 's' : ''}`;

    filteredBadges.forEach((badge) => {
      badgesList.appendChild(createBadgeCard(badge));
    });
  }

  /* =======================
     BADGE CARD COMPONENT
  ======================= */
  function createBadgeCard(badge) {
    const col = document.createElement("div");
    col.className = "col-md-6 col-lg-4 col-xl-3 mb-4";

    const name = badge.name || "Unknown Badge";
    const description = badge.description || "";
    const badgeType = badge.badge_type || "completion_count";
    const threshold = badge.threshold_value || 1;
    const pointsReward = badge.points_reward || 0;
    const isEarned = badge.earned || false;
    const earnedDate = badge.earned_date;
    
    const category = getCategoryFromBadgeType(badgeType);
    const emoji = getBadgeEmoji(category);
    const difficulty = getDifficultyLevel(threshold);

    col.innerHTML = `
      <div class="card h-100 ${isEarned ? 'border-success' : 'border-secondary'}">
        <div class="card-body d-flex flex-column align-items-center text-center">
          <div class="display-4 mb-3 ${isEarned ? '' : 'opacity-50'}">${emoji}</div>
          
          <h5 class="card-title mb-2">${escapeHtml(name)}</h5>
          
          <div class="d-flex gap-2 mb-3">
            <span class="badge ${isEarned ? 'bg-success' : 'bg-secondary'}">
              ${isEarned ? '🏆 Earned' : '🔒 Locked'}
            </span>
            <span class="badge bg-warning text-dark">${difficulty}</span>
          </div>
          
          <p class="card-text text-muted small mb-3 flex-grow-1">
            ${escapeHtml(description)}
          </p>
          
          <div class="mb-3">
            <div class="small text-muted mb-1">Requirement:</div>
            <div class="fw-bold">
              ${getRequirementText(badgeType, threshold)}
            </div>
          </div>
          
          <div class="d-flex justify-content-between align-items-center w-100 mt-auto">
            <div class="badge-reward">
              <span class="badge bg-info">+${pointsReward} pts</span>
            </div>
            
            ${isEarned && earnedDate ? `
              <div class="text-muted extra-small">
                Earned: ${formatDate(earnedDate)}
              </div>
            ` : ''}
          </div>
        </div>
      </div>
    `;

    col.addEventListener('click', () => {
      openBadgeDetail(badge);
    });

    return col;
  }

  /* =======================
     RESET BADGES
  ======================= */
  function resetBadges() {
    allBadges = allBadges.map(badge => ({
      ...badge,
      earned: false,
      earned_date: null,
      progress: 0,
      total_required: badge.threshold_value || 1
    }));
    
    updateStats();
    filterBadges();
    loadingState.classList.add("d-none");
  }

  /* =======================
     HELPER FUNCTIONS
  ======================= */
  function getCategoryFromBadgeType(badgeType) {
    const categories = {
      'completion_count': 'challenge',
      'points_total': 'points',
      'streak_days': 'streak',
      'pets_adopted': 'pet',
      'friends_count': 'social',
      'special_event': 'special'
    };
    return categories[badgeType] || 'general';
  }

  function getBadgeEmoji(category) {
    const emojis = {
      'challenge': '🎯',
      'pet': '🐾',
      'streak': '🔥',
      'points': '⭐',
      'social': '👥',
      'special': '🎁',
      'general': '🏆'
    };
    return emojis[category] || emojis.general;
  }

  function getDifficultyLevel(threshold) {
    if (threshold <= 1) return 'EASY';
    if (threshold <= 3) return 'MEDIUM';
    if (threshold <= 5) return 'HARD';
    return 'EXPERT';
  }

  function getRequirementText(badgeType, threshold) {
    const actualThreshold = threshold || 1;
    
    const requirements = {
      'completion_count': `Complete ${actualThreshold} challenge${actualThreshold !== 1 ? 's' : ''}`,
      'points_total': `Earn ${actualThreshold} points`,
      'streak_days': `Maintain a ${actualThreshold}-day streak`,
      'pets_adopted': `Adopt ${actualThreshold} pet${actualThreshold !== 1 ? 's' : ''}`,
      'friends_count': `Add ${actualThreshold} friend${actualThreshold !== 1 ? 's' : ''}`,
      'special_event': `Participate in special events`
    };
    return requirements[badgeType] || `Complete requirement ${actualThreshold}`;
  }

  function formatDate(dateString) {
    if (!dateString) return '';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  }

  function showWarning(msg) {
    warningText.textContent = msg;
    warningCard.classList.remove("d-none");
  }

  function hideWarning() {
    warningCard.classList.add("d-none");
  }

  function escapeHtml(text) {
    if (!text) return '';
    const div = document.createElement("div");
    div.textContent = text;
    return div.innerHTML;
  }
});