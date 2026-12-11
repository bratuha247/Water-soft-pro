export type RewardPlacement =
  | 'bonus_coins_100'
  | 'free_hint'
  | 'extra_bottle'
  | 'booster_pack'
  | 'bonus_daily_reward'
  | 'theme_preview';

export interface RewardOutcome {
  granted: boolean;
  placement: RewardPlacement;
  receiptId: string | null;
  reason?: string;
}

export class RewardManager {
  private consumedReceipts = new Set<string>();
  private inFlight = false;

  public canStartRewardedRequest(): boolean {
    return !this.inFlight;
  }

  public beginRequest(): boolean {
    if (this.inFlight) return false;
    this.inFlight = true;
    return true;
  }

  public finishRequest(): void {
    this.inFlight = false;
  }

  public validateAndConsumeReward(
    placement: RewardPlacement,
    rewarded: boolean,
    receiptId: string | null
  ): RewardOutcome {
    if (!rewarded || !receiptId) {
      return {
        granted: false,
        placement,
        receiptId: null,
        reason: 'Rewarded ad was not completed.',
      };
    }

    if (this.consumedReceipts.has(receiptId)) {
      return {
        granted: false,
        placement,
        receiptId,
        reason: 'Duplicate reward receipt rejected.',
      };
    }

    this.consumedReceipts.add(receiptId);
    // Keep bounded memory footprint
    if (this.consumedReceipts.size > 200) {
      const oldest = this.consumedReceipts.values().next().value;
      if (oldest) this.consumedReceipts.delete(oldest);
    }

    return {
      granted: true,
      placement,
      receiptId,
    };
  }
}
