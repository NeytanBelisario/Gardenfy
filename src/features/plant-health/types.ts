export type HealthKind = 'basic' | 'complete';
export type HealthCondition = 'healthy' | 'attention' | 'critical';
export type HealthIssue = {
  category: 'pests' | 'fungus' | 'overwatering' | 'underwatering' | 'sunburn' | 'low-light' | 'nutrients' | 'other';
  title: string;
  likelihood: 'likely' | 'possible';
  /** What the AI saw in the photo. */
  evidence: string;
  actions: string[];
};

/** AI estimate from photos. Never a measurement or a diagnosis; show it as "Estimativa da IA". */
export type HealthAnalysis = {
  requestId: string;
  kind: HealthKind;
  source: 'ai';
  model: string;
  generatedAt: string;
  condition: HealthCondition;
  summary: string;
  /** Empty only when `condition` is `healthy`. */
  issues: HealthIssue[];
  seekHelp?: string;
  /** Present in complete analyses. */
  evolution?: { trend: 'improved' | 'stable' | 'worse' | 'unknown'; note: string };
  plan?: { when: 'today' | 'week' | 'month'; action: string }[];
};

export type HealthContext = {
  scientificName?: string;
  daysSinceWatering?: number;
  wateringIntervalDays?: number;
  lightSpot?: 'sun' | 'bright' | 'shade';
  environment?: 'indoor' | 'outdoor';
};

export type HealthAccess = {
  enabled: boolean;
  freeRemaining: number;
  credits: number;
  /** Server balance, the only one that can be spent. */
  points: number;
  pointsPerCredit: number;
  redeemsRemaining: number;
  /** When the free scans and the redeem limit start over. */
  renewsAt: string;
};
