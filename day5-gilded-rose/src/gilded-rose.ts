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

export class GildedRose {
  items: Array<Item>;

  constructor(items = [] as Array<Item>) {
    this.items = items;
  }

  updateQuality() {
    for (const item of this.items) {
      this.updateItem(item)
    }

    return this.items;
  }

  private updateItem(item: Item) {
    if (item.name == SULFURAS) {
      return
    }
    if (item.name == AGED_BRIE) {
      updateAgedBrie(item)
      return
    }
    if (item.name == BACKSTAGE_PASS) {
      updateBackstagePass(item)
      return
    }
    updateNormalItem(item)
  }
}

function updateAgedBrie(item: Item) {
  if (item.quality < 50) {
    item.quality = item.quality + 1
  }
  item.sellIn = item.sellIn - 1;
  if (item.sellIn < 0 && item.quality < 50) {
    item.quality = item.quality + 1
  }
}

function updateBackstagePass(item: Item) {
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

function updateNormalItem(item: Item) {
  if (item.quality > 0) {
    item.quality = item.quality - 1
  }
  item.sellIn = item.sellIn - 1;
  if (item.sellIn < 0 && item.quality > 0) {
    item.quality = item.quality - 1
  }
}
