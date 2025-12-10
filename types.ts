export type Step = 'HOME' | 'CONTAINERS' | 'ITEMS' | 'RESULTS';

export interface Dimensions {
  length: number;
  width: number;
  height: number;
  unit: 'cm' | 'in';
}

export type ScanSource = 'file' | 'video' | 'camera';

export interface PackingObject {
  id: string;
  type: 'container' | 'item';
  name: string; // Empty string if unknown
  imageUrl: string;
  dimensions: Dimensions;
  source: ScanSource;
  confidence: number;
  selected: boolean;
  manualOverride: boolean;
}

export interface OptimizationResult {
  filledPercentage: number;
  packedCount: number;
  totalCount: number;
  planGrid: string[]; // ASCII rows
  strategy: string;
  recommendations: string[];
}

export interface ScanError {
  hasError: boolean;
  message: string;
  canRetry: boolean;
}