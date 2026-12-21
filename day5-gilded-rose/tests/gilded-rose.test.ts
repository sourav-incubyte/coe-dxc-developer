import { describe, expect, test } from 'vitest'
import { GildedRose, Item } from '../src/gilded-rose'

// Characterisation tests: they lock in what updateQuality() does TODAY,
// including behaviour that looks odd. Refactoring must keep every one green.

const AGED_BRIE = 'Aged Brie'
const BACKSTAGE_PASS = 'Backstage passes to a TAFKAL80ETC concert'
const SULFURAS = 'Sulfuras, Hand of Ragnaros'
const CONJURED = 'Conjured Mana Cake'

// Runs one day for a single item and returns its new sellIn and quality
function updateOnce(name: string, sellIn: number, quality: number) {
  const item = new Item(name, sellIn, quality)
  new GildedRose([item]).updateQuality()
  return { sellIn: item.sellIn, quality: item.quality }
}

describe('Gilded Rose', () => {
  test('keeps the item name', () => {
    const gildedRose = new GildedRose([new Item('foo', 0, 0)])
    const items = gildedRose.updateQuality()
    expect(items[0].name).toBe('foo')
  })

  test('returns the same items it was given, changed in place', () => {
    const items = [new Item('foo', 10, 20)]
    expect(new GildedRose(items).updateQuality()).toBe(items)
  })

  test('updates every item in one call', () => {
    const items = [new Item('foo', 10, 20), new Item(AGED_BRIE, 10, 20), new Item(SULFURAS, 10, 80)]
    new GildedRose(items).updateQuality()
    expect(items.map(i => [i.sellIn, i.quality])).toEqual([[9, 19], [9, 21], [10, 80]])
  })

  test('does nothing for an empty list of items', () => {
    expect(new GildedRose().updateQuality()).toEqual([])
  })
})

describe('normal item', () => {
  test('loses 1 sellIn and 1 quality per day', () => {
    expect(updateOnce('foo', 10, 20)).toEqual({ sellIn: 9, quality: 19 })
  })

  test('still loses only 1 quality on its last day (sellIn 1)', () => {
    expect(updateOnce('foo', 1, 20)).toEqual({ sellIn: 0, quality: 19 })
  })

  test('loses 2 quality once the sell-by date has passed (sellIn 0)', () => {
    expect(updateOnce('foo', 0, 20)).toEqual({ sellIn: -1, quality: 18 })
  })

  test('never goes below 0 quality', () => {
    expect(updateOnce('foo', 10, 0)).toEqual({ sellIn: 9, quality: 0 })
  })

  test('stops at 0 quality when expired with only 1 quality left', () => {
    expect(updateOnce('foo', 0, 1)).toEqual({ sellIn: -1, quality: 0 })
  })

  test('is not clamped to 50 when created above 50', () => {
    expect(updateOnce('foo', 10, 60)).toEqual({ sellIn: 9, quality: 59 })
  })

  test('includes an item named like a built-in object property (toString)', () => {
    expect(updateOnce('toString', 10, 20)).toEqual({ sellIn: 9, quality: 19 })
  })
})

describe('Aged Brie', () => {
  test('gains 1 quality per day', () => {
    expect(updateOnce(AGED_BRIE, 10, 20)).toEqual({ sellIn: 9, quality: 21 })
  })

  test('gains 2 quality once the sell-by date has passed', () => {
    expect(updateOnce(AGED_BRIE, 0, 20)).toEqual({ sellIn: -1, quality: 22 })
  })

  test('never goes above 50 quality', () => {
    expect(updateOnce(AGED_BRIE, 10, 50)).toEqual({ sellIn: 9, quality: 50 })
  })

  test('stops at 50 when expired with 49 quality', () => {
    expect(updateOnce(AGED_BRIE, 0, 49)).toEqual({ sellIn: -1, quality: 50 })
  })
})

describe('Backstage passes', () => {
  test('gain 1 quality with more than 10 days left (sellIn 11)', () => {
    expect(updateOnce(BACKSTAGE_PASS, 11, 20)).toEqual({ sellIn: 10, quality: 21 })
  })

  test('gain 2 quality with 10 days left', () => {
    expect(updateOnce(BACKSTAGE_PASS, 10, 20)).toEqual({ sellIn: 9, quality: 22 })
  })

  test('still gain 2 quality with 6 days left', () => {
    expect(updateOnce(BACKSTAGE_PASS, 6, 20)).toEqual({ sellIn: 5, quality: 22 })
  })

  test('gain 3 quality with 5 days left', () => {
    expect(updateOnce(BACKSTAGE_PASS, 5, 20)).toEqual({ sellIn: 4, quality: 23 })
  })

  test('still gain 3 quality on the last day (sellIn 1)', () => {
    expect(updateOnce(BACKSTAGE_PASS, 1, 20)).toEqual({ sellIn: 0, quality: 23 })
  })

  test('drop to 0 quality after the concert', () => {
    expect(updateOnce(BACKSTAGE_PASS, 0, 20)).toEqual({ sellIn: -1, quality: 0 })
  })

  test('never go above 50 quality', () => {
    expect(updateOnce(BACKSTAGE_PASS, 15, 50)).toEqual({ sellIn: 14, quality: 50 })
  })

  test('stop at 50 with 10 days left and 49 quality', () => {
    expect(updateOnce(BACKSTAGE_PASS, 10, 49)).toEqual({ sellIn: 9, quality: 50 })
  })

  test('stop at 50 with 5 days left and 48 quality', () => {
    expect(updateOnce(BACKSTAGE_PASS, 5, 48)).toEqual({ sellIn: 4, quality: 50 })
  })

  test('for another concert are treated as a normal item', () => {
    expect(updateOnce('Backstage passes to another concert', 10, 20)).toEqual({ sellIn: 9, quality: 19 })
  })
})

describe('Sulfuras', () => {
  test('never changes sellIn or quality', () => {
    expect(updateOnce(SULFURAS, 10, 80)).toEqual({ sellIn: 10, quality: 80 })
  })

  test('never changes even when past its sell-by date', () => {
    expect(updateOnce(SULFURAS, -1, 80)).toEqual({ sellIn: -1, quality: 80 })
  })

  test('keeps whatever quality it was created with (not forced to 80)', () => {
    expect(updateOnce(SULFURAS, 10, 10)).toEqual({ sellIn: 10, quality: 10 })
  })
})

describe('Conjured item', () => {
  test('loses 2 quality per day', () => {
    expect(updateOnce(CONJURED, 10, 20)).toEqual({ sellIn: 9, quality: 18 })
  })

  test('loses 4 quality once the sell-by date has passed', () => {
    expect(updateOnce(CONJURED, 0, 20)).toEqual({ sellIn: -1, quality: 16 })
  })

  test('never goes below 0 quality', () => {
    expect(updateOnce(CONJURED, 10, 1)).toEqual({ sellIn: 9, quality: 0 })
  })

  test('never goes below 0 quality once expired', () => {
    expect(updateOnce(CONJURED, 0, 3)).toEqual({ sellIn: -1, quality: 0 })
  })

  test('includes any item whose name starts with "Conjured"', () => {
    expect(updateOnce('Conjured Sword', 10, 20)).toEqual({ sellIn: 9, quality: 18 })
  })

  test('does not include an item with "Conjured" later in its name', () => {
    expect(updateOnce('Anti-Conjured Charm', 10, 20)).toEqual({ sellIn: 9, quality: 19 })
  })
})
