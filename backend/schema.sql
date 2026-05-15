-- MindTrack+ MySQL schema (minimal)
-- Create a database first, then run this file.

CREATE TABLE IF NOT EXISTS users (
  id INT NOT NULL AUTO_INCREMENT,
  email VARCHAR(255) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY users_email_uq (email)
);

CREATE TABLE IF NOT EXISTS moods (
  id INT NOT NULL AUTO_INCREMENT,
  user_id INT NOT NULL,
  mood VARCHAR(20) NOT NULL,
  note TEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY moods_user_id_idx (user_id),
  KEY moods_created_at_idx (created_at)
);

CREATE TABLE IF NOT EXISTS journal_entries (
  id INT NOT NULL AUTO_INCREMENT,
  user_id INT NOT NULL,
  role VARCHAR(20) NOT NULL,
  content TEXT NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY journal_user_id_idx (user_id),
  KEY journal_created_at_idx (created_at)
);

CREATE TABLE IF NOT EXISTS user_profiles (
  id INT NOT NULL AUTO_INCREMENT,
  user_id INT NOT NULL,
  anonymous_username VARCHAR(50) NOT NULL,
  conditions TEXT NULL,
  match_preference VARCHAR(20) NOT NULL,
  onboarding_completed TIMESTAMP NULL,
  last_active TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY user_profiles_user_id_uq (user_id),
  KEY user_profiles_last_active_idx (last_active)
);

CREATE TABLE IF NOT EXISTS chat_rooms (
  id INT NOT NULL AUTO_INCREMENT,
  user1_id INT NOT NULL,
  user2_id INT NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'active',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY chat_rooms_user1_idx (user1_id),
  KEY chat_rooms_user2_idx (user2_id),
  KEY chat_rooms_users_idx (user1_id, user2_id)
);

CREATE TABLE IF NOT EXISTS chat_messages (
  id INT NOT NULL AUTO_INCREMENT,
  room_id INT NOT NULL,
  user_id INT NOT NULL,
  content TEXT NOT NULL,
  is_flagged TINYINT NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY chat_messages_room_id_idx (room_id),
  KEY chat_messages_created_at_idx (created_at)
);

