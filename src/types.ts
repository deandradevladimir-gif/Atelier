export enum GameState {
  CLOUD = "CLOUD",
  QUEUED = "QUEUED",
  LOCAL = "LOCAL",
  DOWNLOADING = "DOWNLOADING",
  UPLOADING = "UPLOADING",
  MOUNTING = "MOUNTING",
  RUNNING = "RUNNING",
  MOUNTED = "MOUNTED",
  SYNCING = "SYNCING"
}

export interface Game {
  id: string;
  title: string;
  category?: string;
  currentState: GameState;
  metadata?: any;
  assets?: any;
  lutris_slug?: string;
  _installedDir?: string;
  downloadProgress?: number;
  transferStats?: any;
  _runStartTime?: number;
  cloud_paths?: any;
  friend_library_id?: string;
  platform?: string;
}
