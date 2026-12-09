export class ComboSystem {
  private combo = 0;
  private maxCombo = 0;
  private specialCharge = 0; // 0..100
  readonly burstThreshold = 100;

  get count(): number {
    return this.combo;
  }

  get best(): number {
    return this.maxCombo;
  }

  get charge(): number {
    return this.specialCharge;
  }

  get isBurstReady(): boolean {
    return this.specialCharge >= this.burstThreshold;
  }

  registerCorrect(noHintFirstTry: boolean): { combo: number; specialCharge: number; burstReadyNow: boolean } {
    this.combo += 1;
    if (this.combo > this.maxCombo) this.maxCombo = this.combo;
    const chargeGain = noHintFirstTry ? 40 : 28;
    const wasReady = this.isBurstReady;
    this.specialCharge = Math.min(100, this.specialCharge + chargeGain);
    return {
      combo: this.combo,
      specialCharge: this.specialCharge,
      burstReadyNow: !wasReady && this.isBurstReady,
    };
  }

  registerMistake(): { combo: number; specialCharge: number } {
    this.combo = 0;
    // Do not wipe charge completely—soft reduction so students aren't overly punished
    this.specialCharge = Math.max(0, this.specialCharge - 10);
    return { combo: this.combo, specialCharge: this.specialCharge };
  }

  consumeBurst(): boolean {
    if (!this.isBurstReady) return false;
    this.specialCharge = 0;
    return true;
  }

  reset(): void {
    this.combo = 0;
    this.maxCombo = 0;
    this.specialCharge = 0;
  }
}
