// src/types/game.ts

export interface GVaultCatalog {
  last_updated: string;
  version: string;
  games: GameData[];
  is_offline?: boolean;
  success: boolean;
}

export interface UserProfile {
  name: string;
  email: string;
  picture: string;
  password_hash?: string;
}

export interface GameData {
  id: string;
  title: string;
  lutris_slug: string;
  developer: string;
  category?: 'pc' | 'emulator';
  platform?: string;
  assets: GameAssets;
  cloud_paths: CloudPaths;
  metadata: GameMetadata;
  friend_library_id?: string;
  cover_url?: string;
  banner_url?: string;
  logo_url?: string;
}

export interface GameAssets {
  cover?: string;
  banner?: string;
  logo?: string;
  hero_url?: string;
  icon?: string;
}

export interface CloudPaths {
  game_zip?: string;
  sqfs_file?: string;
  sqfs_chunks?: string[];
  prefix_file?: string;
  lutris_config?: string;
  runner_file?: string;
  save_data?: string;
}

export interface GameMetadata {
  runner: string;
  executable_path?: string;
  cover_url?: string;
  hero_url?: string;
  banner?: string;
  logo?: string;
  description?: string;
  version?: string;
  developer?: string;
  date_added?: string;
  playtime_seconds?: number;
  last_played?: string;
  steam_appid?: string;
  use_goldberg?: boolean;
  unlocked_achievements?: string[];
  genres?: string[];
  compressed_size_gb?: number;
  multiplayer?: boolean;
  enabled_mods?: string[];
}

export enum GameInstallState {
  CLOUD = 'CLOUD',
  QUEUED = 'QUEUED',
  DOWNLOADING = 'DOWNLOADING',
  UPLOADING = 'UPLOADING',
  LOCAL = 'LOCAL',
  MOUNTING = 'MOUNTING',
  MOUNTED = 'MOUNTED',
  RUNNING = 'RUNNING',
  SYNCING = 'SYNCING'
}

export interface GameUIState extends GameData {
  currentState: GameInstallState;
  downloadProgress?: number;
  transferStats?: TransferStats;
  _installedDir?: string;
  _runStartTime?: number;
}

export interface TransferStats {
  game_id: string;
  text: string;
  progress: number;
  speed_mbps: number;
  eta_seconds: number;
  transferred_bytes: number;
  total_bytes: number;
  is_upload?: boolean;
}

export interface Friend {
  email: string;
  name: string;
  picture: string;
  photo?: string;
  library_id?: string;
  remote_library_id?: string;
  is_pending?: boolean;
}

export interface QueueItem {
  id: string;
  type: 'download' | 'upload';
  payload: Record<string, unknown>;
}
