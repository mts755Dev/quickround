export interface Player {
  name: string;
  guess?: number;
  submittedAt?: number;
  joinedAt: number;
}

export interface Round {
  id: string;
  question: string;
  answer: number;
  timerDuration: number; // seconds
  status: 'waiting' | 'active' | 'finished';
  createdAt: number;
  startedAt?: number;
  finishedAt?: number;
  players: Player[];
  isAIGenerated: boolean;
}

export interface Analytics {
  totalRounds: number;
  totalPlayers: number;
  aiQuestions: number;
  manualQuestions: number;
  roundTimestamps: number[];
}

export interface RoundResult {
  rank: number;
  playerName: string;
  guess: number;
  difference: number;
  submittedAt: number;
  isWinner: boolean;
  isLoser: boolean;
}

export interface RoundPublicData {
  id: string;
  question: string;
  status: 'waiting' | 'active' | 'finished';
  timerDuration: number;
  timeLeft: number;
  playerCount: number;
  submittedCount: number;
  hasPlayerJoined: boolean;
  hasPlayerGuessed: boolean;
  playerGuess?: number;
}
