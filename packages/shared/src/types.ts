// ============ lo-OS 核心数据类型 ============

// ---- 原始事件 ----
export interface RawEvent {
  id: string;
  deviceId: string;
  eventType: 'location' | 'app_usage' | 'notification' | 'health' | 'screen' | 'keyboard' | 'calendar';
  timestamp: number;
  data: Record<string, unknown>;
  synced: boolean;
}

// ---- 行为时间线 ----
export interface TimelineEntry {
  id: string;
  startTime: number;
  endTime?: number;
  stateSpace?: string;
  stateAction?: string;
  statePlan?: string;
  stateEnergy?: string;
  confidence: number;
  source: 'sensor' | 'template' | 'llm' | 'user_confirmed';
}

// ---- 地点 ----
export interface Location {
  id: string;
  name: string;
  icon: string;
  lat?: number;
  lng?: number;
  geofenceRadius: number;
  wifiFingerprints: string[];
  userSentiment: Record<string, { attitude: string; frequency?: string }>;
  stats: LocationStats;
  createdAt: number;
}

export interface LocationStats {
  totalVisits: number;
  avgStayDuration: string;
  attendanceRate?: number;
  phoneUsageDuringVisit?: string;
}

// ---- 记忆物件 ----
export interface Memory {
  id: string;
  locationId?: string;
  type: 'achievement' | 'social' | 'habit' | 'travel' | 'emotion' | 'milestone';
  content: string;
  sceneObject?: string;
  createdAt: number;
}

// ---- 意图 ----
export interface Intent {
  id: string;
  type: 'preference' | 'event' | 'emotion' | 'directive';
  content: string;
  decayType: 'permanent' | 'daily' | 'gradual' | 'on_complete';
  weight: number;
  expiresAt?: number;
  createdAt: number;
}

// ---- 社交关系 ----
export interface Relationship {
  id: string;
  name: string;
  avatar?: string;
  relationshipType: string;
  intimacyLevel: number;
  birthday?: string;
  notes: Record<string, unknown>;
  lastInteraction?: number;
}

// ---- 搭档对话 ----
export interface Conversation {
  id: string;
  role: 'companion' | 'user';
  content: string;
  interactionLevel: 'L1' | 'L2' | 'L3' | 'L4';
  userResponse?: string;
  createdAt: number;
}

// ---- 五维状态切片 ----
export interface StateDimensions {
  space: DimensionSlice;
  plan: DimensionSlice;
  action: DimensionSlice;
  intent: DimensionSlice;
  energy: DimensionSlice;
  emotion?: DimensionSlice;
}

export interface DimensionSlice {
  icon: string;
  label: string;
  value: string;
  confidence: number;
  confidenceLevel: 'high' | 'medium' | 'low' | 'unknown';
  source: string;
}

// ---- 情绪锚点 (ENI) ----
export interface EmotionAnchor {
  id: string;
  type: 'flow' | 'anxious' | 'low' | 'excited' | 'relaxed' | 'focused';
  timestamp: number;
  location: string;
  weather?: string;
  activity: string;
  duration: number;
  physiological?: Record<string, number>;
}

// ---- 搭档气泡 ----
export interface BubbleData {
  text: string;
  reason?: string;
  replies: BubbleReply[];
}

export interface BubbleReply {
  text: string;
  type: '' | 'primary' | 'warn' | 'danger';
}

// ---- 搭档状态 ----
export interface CompanionState {
  action: string;
  mood: 'relaxed' | 'rush' | 'reading' | 'working' | 'greeting' | 'sleepy' | 'thinking' | 'curious';
}

// ---- 推断结果 ----
export interface InferenceResult {
  summary: string;
  confidence: number;
  level: 'high' | 'medium' | 'low' | 'fail';
  dimensions: StateDimensions;
  reason: string;
}

// ---- 地图数据 ----
export interface MapMarker {
  x: number;
  y: number;
  label: string;
  type: 'home' | 'school' | 'food' | 'poi' | 'suggest' | 'unknown';
  isCurrent?: boolean;
}

export interface MapPath {
  x: number;
  y: number;
}

// ---- 目标 ----
export interface Goal {
  id: string;
  title: string;
  detail: string;
  progress: number;
  color: string;
  source: 'user_set' | 'conversation' | 'commitment';
  createdAt: number;
  expiresAt?: number;
}

// ---- 习惯偏好 ----
export interface Habit {
  id: string;
  text: string;
  source: string;
  decayType: 'permanent' | 'daily' | 'gradual';
  weight: number;
  createdAt: number;
}
