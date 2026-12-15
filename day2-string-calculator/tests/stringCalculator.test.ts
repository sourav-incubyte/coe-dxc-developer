import { describe, it, expect,test } from 'vitest'
import { add } from '../src/stringCalculator'

describe('add', () => {
  it('returns 0 for empty string', () => {
    expect(add('')).toBe(0)
  })
})  

test('return number for single input',()=>{
    expect(add('1')).toBe(1)
})


