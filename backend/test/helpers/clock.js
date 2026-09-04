class FakeClock {
  constructor(initial) {
    this.set(initial || new Date(2026, 8, 5, 20, 0, 0));
  }

  now() {
    return new Date(this.current.getTime());
  }

  set(value) {
    this.current = value instanceof Date ? new Date(value.getTime()) : new Date(value);
    if (Number.isNaN(this.current.getTime())) {
      throw new Error('FakeClock : date invalide');
    }
  }

  advanceMs(milliseconds) {
    this.current = new Date(this.current.getTime() + milliseconds);
  }
}

function atLocal(year, month, day, hours = 0, minutes = 0, seconds = 0) {
  return new Date(year, month - 1, day, hours, minutes, seconds);
}

module.exports = {
  FakeClock,
  atLocal,
};
