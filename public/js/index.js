document.addEventListener("DOMContentLoaded", function() {
  console.log("Homepage loaded");
  
  // DOM Elements
  const challengeList = document.getElementById("challengeList");
  const dailyChallengeText = document.getElementById("dailyChallengeText");
  const petList = document.getElementById("petList");
  const badgesList = document.getElementById("badgesList");

  // Stats elements
  const totalChallengesEl = document.getElementById("totalChallenges");
  const totalPointsEl = document.getElementById("totalPoints");
  const badgesCountEl = document.getElementById("badgesCount");
  const currentRankEl = document.getElementById("currentRank");

  const token = localStorage.getItem("token");

  // Load sections
  loadChallenges();
  loadPets();
  loadBadges();
  loadStats();

  /* =======================
     Challenges
  ======================= */
  function loadChallenges() {
    if (!challengeList) return;

    challengeList.innerHTML = `
      <div class="col-12 text-center">
        <div class="spinner-border text-primary spinner-border-sm" role="status">
          <span class="visually-hidden">Loading...</span>
        </div>
      </div>
    `;

    fetchMethod(
      currentUrl + "/api/challenges",
      function(status, response) {
        if (status === 200 && Array.isArray(response)) {
          displayChallenges(response);
        } else {
          showSampleChallenges();
        }
      },
      "GET",
      null,
      token
    );
  }

  function displayChallenges(challenges) {
    challengeList.innerHTML = "";
    
    if (!challenges || challenges.length === 0) {
      showSampleChallenges();
      return;
    }

    const preview = challenges.slice(0, 3);
    
    preview.forEach(function(challenge, index) {
      const col = document.createElement("div");
      col.className = "col-md-4 mb-4";
      
      col.innerHTML = `
        <div class="card h-100">
          <div class="card-body">
            <div class="d-flex justify-content-between align-items-start mb-2">
              <span class="badge bg-primary">+${challenge.points} pts</span>
              <small class="text-muted">#${challenge.challenge_id}</small>
            </div>
            <h6 class="card-title">${escapeHtml(challenge.description)}</h6>
            <a href="/wellnesschallenge.html" class="btn btn-outline-primary btn-sm mt-3 w-100">
              View Challenge
            </a>
          </div>
        </div>
      `;
      
      challengeList.appendChild(col);
      
      if (index === 0 && dailyChallengeText) {
        dailyChallengeText.textContent = challenge.description;
      }
    });
  }

  function showSampleChallenges() {
    const sampleChallenges = [
      { description: "Sleep like a boss - Get 7+ hours of sleep", points: 10 },
      { description: "Stairs over elevator? Respect. - Take the stairs today", points: 20 },
      { description: "Digital detox (mini edition) - No phone for 1 hour", points: 10 }
    ];
    
    challengeList.innerHTML = "";
    
    sampleChallenges.forEach(function(challenge, index) {
      const col = document.createElement("div");
      col.className = "col-md-4 mb-4";
      
      col.innerHTML = `
        <div class="card h-100">
          <div class="card-body">
            <div class="d-flex justify-content-between align-items-start mb-2">
              <span class="badge bg-primary">+${challenge.points} pts</span>
              <small class="text-muted">Sample</small>
            </div>
            <h6 class="card-title">${challenge.description}</h6>
            <a href="/wellnesschallenge.html" class="btn btn-outline-primary btn-sm mt-3 w-100">
              View Challenge
            </a>
          </div>
        </div>
      `;
      
      challengeList.appendChild(col);
      
      if (index === 0 && dailyChallengeText) {
        dailyChallengeText.textContent = challenge.description;
      }
    });
  }

  /* =======================
     Pets
  ======================= */
  function loadPets() {
    if (!petList) return;
    showSamplePets();
  }

  function showSamplePets() {
    const samplePets = [
      { name: "Sleepy Fox", type: "fox", level: 1 },
      { name: "Jogging Bunny", type: "bunny", level: 2 }
    ];
    
    petList.innerHTML = "";
    
    samplePets.forEach(function(pet) {
      const col = document.createElement("div");
      col.className = "col-md-6 mb-3";
      
      col.innerHTML = `
        <div class="card h-100">
          <div class="card-body text-center">
            <div class="display-6 mb-2">
              ${getPetEmoji(pet.type)}
            </div>
            <h6 class="card-title">${pet.name}</h6>
            <div class="d-flex justify-content-center gap-2 mt-2">
              <span class="badge bg-info">Level ${pet.level}</span>
              <span class="badge bg-success">❤️ 50</span>
            </div>
          </div>
        </div>
      `;
      
      petList.appendChild(col);
    });
  }

  function getPetEmoji(type) {
    if (type === 'fox') return '🦊';
    if (type === 'bunny') return '🐰';
    if (type === 'turtle') return '🐢';
    if (type === 'owl') return '🦉';
    if (type === 'puppy') return '🐶';
    return '🐾';
  }

  /* =======================
     Badges
  ======================= */
  function loadBadges() {
    if (!badgesList) return;
    showSampleBadges();
  }

  function showSampleBadges() {
    const sampleBadges = [
      { name: "First Step", description: "Complete your first challenge" },
      { name: "Getting Started", description: "Complete 3 challenges" },
      { name: "Challenge Enthusiast", description: "Complete 5 challenges" },
      { name: "Point Collector", description: "Earn 100 points" }
    ];
    
    badgesList.innerHTML = "";
    
    sampleBadges.forEach(function(badge) {
      const col = document.createElement("div");
      col.className = "col-md-6 col-lg-3 mb-3";
      
      col.innerHTML = `
        <div class="card h-100">
          <div class="card-body text-center">
            <div class="display-6 mb-2">🏆</div>
            <h6 class="card-title">${badge.name}</h6>
            <p class="card-text small text-muted">${badge.description}</p>
            <span class="badge bg-secondary">Locked</span>
          </div>
        </div>
      `;
      
      badgesList.appendChild(col);
    });
  }

  /* =======================
     Stats
  ======================= */
function loadStats() {
  // Defaults (logged out)
  if (totalChallengesEl) totalChallengesEl.textContent = "0";
  if (totalPointsEl) totalPointsEl.textContent = "0";
  if (badgesCountEl) badgesCountEl.textContent = "0";
  if (currentRankEl) currentRankEl.textContent = "Newbie 🐣";

  if (!token) return;

  // Load points
  fetchMethod(
    currentUrl + "/api/player/points",
    function (status, response) {
      if (status === 200 && response?.points !== undefined) {
        const points = response.points;

        if (totalPointsEl) {
          totalPointsEl.textContent = points;
        }

        if (currentRankEl) {
          currentRankEl.textContent = getRank(points);
        }
      }
    },
    "GET",
    null,
    token
  );
}


const ctaSection = document.getElementById("ctaSection");

if (token && ctaSection) {
  ctaSection.classList.add("d-none");
}


  /* =======================
     Helper
  ======================= */
  function escapeHtml(text) {
    if (!text) return '';
    const div = document.createElement("div");
    div.textContent = text;
    return div.innerHTML;
  }
});


function getRank(points) {
  if (points >= 1000) return "Master 🏆";
  if (points >= 500) return "Expert 🔥";
  if (points >= 200) return "Intermediate ⭐";
  if (points >= 50) return "Beginner 🌱";
  return "Newbie 🐣";
}
