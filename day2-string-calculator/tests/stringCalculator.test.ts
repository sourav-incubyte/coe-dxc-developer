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


test('return sum of two numbers separated by comma',()=>{
    expect(add('1,5')).toBe(6)
})

test('return sum of multiple numbers separated by comma',()=>{
    expect(add('1,5,3')).toBe(9)
})

test('add numbers separated by newlines',()=>{
    expect(add('1\n5,3')).toBe(9)
})

test('support custom delimiter',()=>{
    expect(add('//;\n1;2')).toBe(3)
})

test('throw error for negative number',()=>{
    expect(()=>add('1,5,-3,2')).toThrow('negatives not allowed: -3')
})

test('ignore number greater than 1000',()=>{
    expect(add('1,5,1001,2')).toBe(8)
})

test('ignore number greater than 1000',()=>{
    expect(add('1001,2')).toBe(2)
})

test('2,1000 should equal 1002',()=>{
    expect(add('1000,2')).toBe(1002)
})


test('throw error for single negative number',()=>{
    expect(()=>add('-5')).toThrow('negatives not allowed: -5')
})

test('show all negative numbers in error message',()=>{
    expect(()=>add('1,-2,3,-4')).toThrow('negatives not allowed: -2,-4')
})


test('Add numbers separated by multiple line separators',()=>{
    expect(add('1\n2,3\n4')).toBe(10)
})