export class Item {
  name: string;
  sellIn: number;
  quality: number;

  constructor(name, sellIn, quality) {
    this.name = name;
    this.sellIn = sellIn;
    this.quality = quality;
  }
}

const AGED_BRIE = 'Aged Brie'
const BACKSTAGE_PASS = 'Backstage passes to a TAFKAL80ETC concert'
const SULFURAS = 'Sulfuras, Hand of Ragnaros'
const CONJURED_PREFIX = 'Conjured'

// Each kind of item knows how one day changes it
interface ItemUpdater {
  update(item: Item): void
}

class NormalItem implements ItemUpdater {
  update(item: Item) {
    if (item.quality > 0) {
      item.quality = item.quality - 1
    }
    item.sellIn = item.sellIn - 1;
    if (item.sellIn < 0 && item.quality > 0) {
      item.quality = item.quality - 1
    }
  }
}

class AgedBrie implements ItemUpdater {
  update(item: Item) {
    if (item.quality < 50) {
      item.quality = item.quality + 1
    }
    item.sellIn = item.sellIn - 1;
    if (item.sellIn < 0 && item.quality < 50) {
      item.quality = item.quality + 1
    }
  }
}

class BackstagePass implements ItemUpdater {
  update(item: Item) {
    if (item.quality < 50) {
      item.quality = item.quality + 1
      if (item.sellIn < 11 && item.quality < 50) {
        item.quality = item.quality + 1
      }
      if (item.sellIn < 6 && item.quality < 50) {
        item.quality = item.quality + 1
      }
    }
    item.sellIn = item.sellIn - 1;
    if (item.sellIn < 0) {
      item.quality = 0
    }
  }
}

class Conjured implements ItemUpdater {
  update(item: Item) {
    item.quality = Math.max(0, item.quality - 2)
    item.sellIn = item.sellIn - 1
    if (item.sellIn < 0) {
      item.quality = Math.max(0, item.quality - 2)
    }
  }
}

// Legendary: never has to be sold and never changes
class Sulfuras implements ItemUpdater {
  update(item: Item) {}
}

// A Map, not a plain object: a plain object also "has" keys like toString
const updaters = new Map<string, ItemUpdater>([
  [AGED_BRIE, new AgedBrie()],
  [BACKSTAGE_PASS, new BackstagePass()],
  [SULFURAS, new Sulfuras()],
])

// Any item without a special rule is a normal item
function updaterFor(name: string): ItemUpdater {
  if (name.startsWith(CONJURED_PREFIX)) {
    return new Conjured()
  }
  return updaters.get(name) ?? new NormalItem()
}

export class GildedRose {
  items: Array<Item>;

  constructor(items = [] as Array<Item>) {
    this.items = items;
  }

  updateQuality() {
    for (const item of this.items) {
      updaterFor(item.name).update(item)
    }

    return this.items;
  }
}
