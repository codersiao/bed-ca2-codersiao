const pool = require("../services/db");
const bcrypt = require("bcrypt");

const saltRounds = 10;

const callback = (error) => {
  if (error) {
    console.error("❌ Error creating database:", error);
  } else {
    console.log("✅ Database initialised successfully");
  }
  process.exit();
};

// 🔐 Admin password = "password"
bcrypt.hash("password", saltRounds, (error, hash) => {
  if (error) {
    console.error("Error hashing password:", error);
    process.exit(1);
  }

  const SQLSTATEMENT = `

DROP DATABASE IF EXISTS wellness_system;
CREATE DATABASE wellness_system;
USE wellness_system;


CREATE TABLE \`User\` (
  id INT AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(255) NOT NULL UNIQUE,
  email VARCHAR(255) NOT NULL UNIQUE,
  password VARCHAR(255) NOT NULL,
  role VARCHAR(20) NOT NULL DEFAULT 'user',
  created_on TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_on TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  last_login_on TIMESTAMP NULL
);

CREATE TABLE Player (
  player_id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL UNIQUE,
  points INT DEFAULT 0,
  FOREIGN KEY (user_id) REFERENCES \`User\`(id) ON DELETE CASCADE
);

CREATE TABLE WellnessChallenge (
  challenge_id INT AUTO_INCREMENT PRIMARY KEY,
  creator_id INT NOT NULL,
  description TEXT NOT NULL,
  points INT NOT NULL,
  FOREIGN KEY (creator_id) REFERENCES \`User\`(id) ON DELETE CASCADE
);

CREATE TABLE UserCompletion (
  completion_id INT AUTO_INCREMENT PRIMARY KEY,
  challenge_id INT NOT NULL,
  user_id INT NOT NULL,
  details TEXT NOT NULL,
  points INT NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (challenge_id) REFERENCES WellnessChallenge(challenge_id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES \`User\`(id) ON DELETE CASCADE
);

CREATE TABLE PetSpecies (
  species_id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  description TEXT,
  wellness_focus VARCHAR(50),
  rarity VARCHAR(50),
  adoption_cost INT NOT NULL
);

CREATE TABLE Badge (
  badge_id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  description TEXT,
  badge_type VARCHAR(50) NOT NULL,
  threshold_value INT NOT NULL,
  points_reward INT DEFAULT 0
);

CREATE TABLE UserPet (
  pet_id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  species_id INT NOT NULL,
  pet_name VARCHAR(50) NOT NULL,
  level INT NOT NULL DEFAULT 1,
  exp INT NOT NULL DEFAULT 0,
  happiness INT NOT NULL DEFAULT 50,
  last_fed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  multiplier DECIMAL(3,2) DEFAULT 1.00, 
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_userpet_user
    FOREIGN KEY (user_id)
    REFERENCES \`User\`(id)
    ON DELETE CASCADE,
  CONSTRAINT fk_userpet_species
    FOREIGN KEY (species_id)
    REFERENCES PetSpecies(species_id)
    ON DELETE RESTRICT
);

CREATE TABLE UserBadge (
  user_id INT NOT NULL,
  badge_id INT NOT NULL,
  earned_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id, badge_id),
  FOREIGN KEY (user_id) REFERENCES \`User\`(id) ON DELETE CASCADE,
  FOREIGN KEY (badge_id) REFERENCES Badge(badge_id) ON DELETE CASCADE
);

CREATE TABLE reviews (
  review_id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  challenge_id INT NOT NULL,
  rating INT NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (user_id, challenge_id),
  FOREIGN KEY (user_id) REFERENCES \`User\`(id) ON DELETE CASCADE,
  FOREIGN KEY (challenge_id) REFERENCES WellnessChallenge(challenge_id) ON DELETE CASCADE
);

CREATE TABLE shop_items (
  item_id INT AUTO_INCREMENT PRIMARY KEY,
  item_name VARCHAR(50) NOT NULL,
  item_type ENUM('food','toy','training') NOT NULL,
  happiness_boost INT DEFAULT 0,
  exp_boost INT DEFAULT 0,
  price INT NOT NULL
);

CREATE TABLE inventory (
  inventory_id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  item_id INT NOT NULL,
  acquired_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES \`User\`(id) ON DELETE CASCADE,
  FOREIGN KEY (item_id) REFERENCES shop_items(item_id) ON DELETE CASCADE
);

-- Insert sample data
INSERT INTO \`User\` (username, email, password, role) VALUES
('admin', 'admin@wellness.com', '${hash}', 'admin'),
('alice', 'alice@wellness.com', '${hash}', 'user'),
('bob', 'bob@wellness.com', '${hash}', 'user');

INSERT INTO Player (user_id, points) VALUES
(1, 100),
(2, 50),
(3, 50);

INSERT INTO WellnessChallenge (creator_id, description, points) VALUES
(1, 'Sleep like a boss - Get 7+ hours of sleep', 10),
(1, 'Stairs over elevator? Respect. - Take the stairs today', 20),
(2, 'Digital detox (mini edition) - No phone for 1 hour', 10),
(2, 'Touch grass IRL - Take a 15-minute walk outside', 10),
(2, 'IRL > DMs - Talk to a friend face-to-face', 20),
(3, 'Declutter your chaos - Clean your desk or room', 20),
(3, 'Help a homie - Assist someone without being asked', 20);

INSERT INTO reviews (user_id, challenge_id, rating, comment, created_at) VALUES
(2, 1, 5, 'This really improved my sleep schedule! Feeling more energetic.', '2024-01-10 08:30:00'),
(3, 1, 4, 'Great challenge, but sometimes hard to get 7 hours with work.', '2024-01-11 09:15:00'),
(1, 2, 5, 'Excellent way to stay active throughout the day!', '2024-01-12 14:20:00'),
(2, 2, 3, 'Good for office days, but I work from home mostly.', '2024-01-13 10:45:00'),
(3, 3, 5, 'Life-changing! Helped me break my phone addiction.', '2024-01-14 16:30:00'),
(1, 3, 4, 'Hard but rewarding. Need to do this more often.', '2024-01-15 11:20:00'),
(2, 4, 5, 'Loved the fresh air! Simple but effective.', '2024-01-16 15:45:00'),
(3, 4, 5, 'Made me appreciate nature more.', '2024-01-17 09:30:00'),
(1, 5, 4, 'Good for social anxiety. Needs more variety.', '2024-01-18 18:20:00'),
(2, 5, 5, 'Strengthened my friendships!', '2024-01-19 17:15:00'),
(3, 6, 5, 'My room has never been cleaner!', '2024-01-20 13:10:00'),
(1, 6, 4, 'Productivity increased after cleaning.', '2024-01-21 10:25:00'),
(2, 7, 5, 'Made me feel good about helping others.', '2024-01-22 12:30:00'),
(3, 7, 5, 'Best feeling ever! Will do this more often.', '2024-01-23 14:40:00');

INSERT INTO UserCompletion (challenge_id, user_id, details, points) VALUES
(1, 2, 'Slept 8 hours for 5 days straight', 10),
(2, 1, 'Took stairs at work all week', 20),
(3, 3, 'Stayed off phone during dinner time', 10),
(4, 2, 'Walked in the park for 20 minutes', 10),
(5, 1, 'Had coffee with a friend', 20),
(1, 3, 'Consistent 7-hour sleep for a week', 10),
(2, 2, 'Used stairs instead of elevator', 20);

INSERT INTO PetSpecies (name, description, wellness_focus, rarity, adoption_cost) VALUES
('Sleepy Fox', 'Loves sleep challenges.', 'sleep', 'common', 20),
('Jogging Bunny', 'Thrives on fitness habits.', 'fitness', 'common', 20),
('Happy Turtle', 'Encourages consistency.', 'consistency', 'common', 20),
('Focus Owl', 'Great for study sessions.', 'focus', 'common', 20),
('Calm Capybara', 'Helps manage stress.', 'mindfulness', 'uncommon', 35),
('Energetic Puppy', 'Rewards social behaviour.', 'social', 'uncommon', 35),
('Zen Deer', 'Encourages balance.', 'balance', 'uncommon', 35),
('Zen Cat', 'Master of calm.', 'mindfulness', 'rare', 50),
('Golden Phoenix', 'Symbol of discipline.', 'discipline', 'rare', 70),
('Celestial Dragon', 'Ultimate consistency reward.', 'consistency', 'legendary', 100);


INSERT INTO Badge (name, description, badge_type, threshold_value, points_reward) VALUES
('First Step', 'Complete your first challenge', 'completion_count', 1, 10),
('Getting Started', 'Complete 3 challenges', 'completion_count', 3, 25),
('Challenge Enthusiast', 'Complete 5 challenges', 'completion_count', 5, 50);

INSERT INTO shop_items (item_name, item_type, happiness_boost, exp_boost, price)
VALUES
('Basic Kibble', 'food', 10, 0, 20),
('Premium Meal', 'food', 25, 0, 50),
('Gourmet Feast', 'food', 40, 0, 90),
('Rubber Ball', 'toy', 15, 0, 35),
('Cozy Bed', 'toy', 30, 0, 70),
('Training Manual', 'training', 0, 20, 40),
('Skill Book', 'training', 0, 50, 90)
`;

  pool.query(SQLSTATEMENT, callback);
});