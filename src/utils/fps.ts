export class RollingAverage {
  private values: number[] = [];
  private index = 0;

  constructor(private size = 30) {}

  public add(val: number): void {
    if (this.values.length < this.size) {
      this.values.push(val);
    } else {
      this.values[this.index] = val;
      this.index = (this.index + 1) % this.size;
    }
  }

  public average(): number {
    if (this.values.length === 0) return 0;
    const sum = this.values.reduce((a, b) => a + b, 0);
    return sum / this.values.length;
  }
}
