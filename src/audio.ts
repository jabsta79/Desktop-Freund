// DeskMii is intentionally 100% silent (zero audio output).
// This no-op shim keeps call sites lightweight while preserving beat phase timing for dance animations.

class SilentSoundEngine {
  private musicRunning = false;
  private musicStartTime = 0;
  private musicBpm = 108;

  public setMuted(_muted: boolean): void {}

  public isMuted(): boolean {
    return true;
  }

  public startMusic(trackIndex: number): void {
    const bpms = [108, 92, 124];
    this.musicBpm = bpms[trackIndex % bpms.length] ?? 108;
    this.musicRunning = true;
    this.musicStartTime = performance.now();
  }

  public stopMusic(): void {
    this.musicRunning = false;
  }

  public getMusicBeatPhase(): number {
    if (!this.musicRunning) return 0;
    const elapsedSec = (performance.now() - this.musicStartTime) / 1000;
    return (elapsedSec * (this.musicBpm / 60)) % 1;
  }

  public playStart(): void {}
  public playPet(): void {}
  public playPickup(): void {}
  public playLand(): void {}
  public playClimbGrip(): void {}
  public playIconNudge(): void {}
  public playPopcornCrunch(): void {}
  public playPageFlip(): void {}
  public playPenScratch(): void {}
  public playFoodToss(): void {}
  public playChew(): void {}
  public playCanFizz(): void {}
  public playPeekGiggle(): void {}
  public playMealDone(): void {}
  public playCoinEarn(): void {}
  public playBadFood(): void {}
  public playBubble(): void {}
  public playShower(): void {}
  public playBallBounce(_combo = 0): void {}
  public playSleepToggle(_sleeping: boolean): void {}
  public playLevelUp(): void {}
  public playAttention(): void {}
}

export const soundEngine = new SilentSoundEngine();
